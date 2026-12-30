import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Eye, Pencil, Upload, UserCheck, MessageSquare, Download } from 'lucide-react';
import api, { getDocumentDownloadUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function ProposalsPage() {
  const { user, hasRole } = useAuth();
  const [proposals, setProposals] = useState([]);
  const [reviewersList, setReviewersList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [activeProposal, setActiveProposal] = useState(null);
  const [selectedReviewers, setSelectedReviewers] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const reviewForm = useForm();

  const fetchProposals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/proposals', {
        params: { page, limit: 10, search, status: statusFilter },
      });
      setProposals(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load proposals');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchProposals();
  }, [fetchProposals]);

  useEffect(() => {
    if (hasRole('admin', 'coordinator')) {
      api.get('/admin/users', { params: { limit: 100 } })
        .then((res) => {
          const eligible = (res.data.data || []).filter((u) => ['supervisor', 'examiner', 'coordinator'].includes(u.role));
          setReviewersList(eligible);
        })
        .catch(() => {});
    }
  }, [hasRole]);

  const openCreate = () => {
    setEditing(null);
    setUploadFile(null);
    reset({
      title: '',
      abstract: '',
      background: '',
      problemStatement: '',
      objectives: '',
      researchQuestions: '',
      significance: '',
      scope: '',
      methodology: '',
      references: '',
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setUploadFile(null);
    reset({
      title: row.title,
      abstract: row.abstract,
      background: row.background,
      problemStatement: row.problemStatement,
      objectives: (row.objectives || []).join('\n'),
      researchQuestions: (row.researchQuestions || []).join('\n'),
      significance: row.significance,
      scope: row.scope,
      methodology: row.methodology,
      references: (row.references || []).join('\n'),
    });
    setFormOpen(true);
  };

  const submitProposal = async (values, submitNow = false) => {
    try {
      const payload = {
        ...values,
        objectives: values.objectives.split('\n').map((s) => s.trim()).filter(Boolean),
        researchQuestions: values.researchQuestions.split('\n').map((s) => s.trim()).filter(Boolean),
        references: values.references.split('\n').map((s) => s.trim()).filter(Boolean),
        submitNow,
      };

      let saved;
      if (editing) {
        const res = await api.put(`/proposals/${editing._id}`, payload);
        saved = res.data.data;
      } else {
        const res = await api.post('/proposals', payload);
        saved = res.data.data;
      }

      if (uploadFile && saved?._id) {
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('title', `${saved.title} - Proposal Document`);
        await api.post(`/proposals/${saved._id}/upload`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success(submitNow ? 'Proposal submitted for review!' : 'Proposal draft saved');
      setFormOpen(false);
      fetchProposals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save proposal');
    }
  };

  const viewDetails = async (row) => {
    try {
      const { data } = await api.get(`/proposals/${row._id}`);
      setDetailData(data.data);
      setDetailOpen(true);
    } catch {
      toast.error('Failed to load proposal details');
    }
  };

  const openAssignReviewers = (row) => {
    setActiveProposal(row);
    setSelectedReviewers((row.assignedReviewers || []).map((r) => r._id || r));
    setAssignOpen(true);
  };

  const handleAssignReviewers = async () => {
    try {
      await api.post(`/proposals/${activeProposal._id}/assign-reviewers`, {
        reviewerIds: selectedReviewers,
      });
      toast.success('Reviewers assigned');
      setAssignOpen(false);
      fetchProposals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign reviewers');
    }
  };

  const openReviewModal = (row) => {
    setActiveProposal(row);
    reviewForm.reset({
      decision: 'Approved',
      score: 85,
      comments: '',
      strengths: '',
      weaknesses: '',
      recommendations: '',
      finalizeStatus: '',
    });
    setReviewOpen(true);
  };

  const onReviewSubmit = async (values) => {
    try {
      await api.post(`/proposals/${activeProposal._id}/review`, values);
      toast.success('Proposal review recorded');
      setReviewOpen(false);
      fetchProposals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Proposal Title',
      render: (r) => (
        <div className="max-w-xs">
          <p className="font-medium text-slate-900 truncate">{r.title}</p>
          <p className="text-xs text-slate-500">v{r.version} &bull; {r.department?.code}</p>
        </div>
      ),
    },
    {
      key: 'student',
      label: 'Student',
      render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}`,
    },
    {
      key: 'reviewers',
      label: 'Reviewers',
      render: (r) =>
        r.assignedReviewers?.length > 0 ? (
          <span className="text-xs text-slate-700">{r.assignedReviewers.length} assigned</span>
        ) : (
          <span className="text-xs text-slate-400">None</span>
        ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'submittedAt',
      label: 'Submitted',
      render: (r) => (r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : 'Draft'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => viewDetails(r)} className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50" title="View Proposal">
            <Eye className="w-4 h-4" />
          </button>
          {user?.role === 'student' && ['Draft', 'Revision Required'].includes(r.status) && (
            <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50" title="Edit / Resubmit">
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {hasRole('admin', 'coordinator') && (
            <button onClick={() => openAssignReviewers(r)} className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50" title="Assign Reviewers">
              <UserCheck className="w-4 h-4" />
            </button>
          )}
          {hasRole('admin', 'coordinator', 'supervisor', 'examiner') && r.status !== 'Draft' && (
            <button onClick={() => openReviewModal(r)} className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50" title="Review / Decide">
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Research Proposals"
        subtitle="Submit, review, revise, and approve graduate research proposals."
        actions={
          user?.role === 'student' && (
            <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> New Proposal
            </button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={proposals}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search proposal title or abstract..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Statuses</option>
            {['Draft', 'Submitted', 'Under Review', 'Revision Required', 'Approved', 'Rejected'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />

      {/* Proposal Create / Edit Modal */}
      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Research Proposal' : 'Submit Research Proposal'} size="xl">
        <form className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Research Title *</label>
            <input {...register('title', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Abstract *</label>
            <textarea {...register('abstract', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Background of the Study *</label>
              <textarea {...register('background', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Problem Statement *</label>
              <textarea {...register('problemStatement', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Research Objectives (one per line) *</label>
              <textarea {...register('objectives', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Research Questions (one per line)</label>
              <textarea {...register('researchQuestions')} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Significance of the Study *</label>
              <textarea {...register('significance', { required: true })} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scope of the Study *</label>
              <textarea {...register('scope', { required: true })} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Research Methodology *</label>
            <textarea {...register('methodology', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">References (one per line)</label>
            <textarea {...register('references')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Supporting Document (PDF or DOCX)</label>
            <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 text-xs text-slate-600">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>{uploadFile ? uploadFile.name : 'Choose PDF or DOCX file (max 20MB)'}</span>
              <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => setUploadFile(e.target.files[0])} />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit((v) => submitProposal(v, false))}
              className="px-4 py-2 text-sm bg-slate-700 text-white rounded-lg hover:bg-slate-800"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit((v) => submitProposal(v, true))}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Submit Proposal
            </button>
          </div>
        </form>
      </Modal>

      {/* Proposal Detail Modal */}
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} title="Proposal Details & Review History" size="xl">
        {detailData && (
          <div className="space-y-5 text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{detailData.proposal.title}</h3>
                <p className="text-slate-500 mt-1">
                  By {detailData.proposal.student?.user?.firstName} {detailData.proposal.student?.user?.lastName} &bull; Version {detailData.proposal.version}
                </p>
              </div>
              <StatusBadge status={detailData.proposal.status} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><strong className="text-slate-700 block mb-1">Abstract</strong><p className="text-slate-600">{detailData.proposal.abstract}</p></div>
              <div><strong className="text-slate-700 block mb-1">Problem Statement</strong><p className="text-slate-600">{detailData.proposal.problemStatement}</p></div>
              <div><strong className="text-slate-700 block mb-1">Methodology</strong><p className="text-slate-600">{detailData.proposal.methodology}</p></div>
              <div><strong className="text-slate-700 block mb-1">Significance & Scope</strong><p className="text-slate-600">{detailData.proposal.significance} — {detailData.proposal.scope}</p></div>
            </div>

            {detailData.proposal.documents?.length > 0 && (
              <div>
                <strong className="text-slate-700 block mb-2">Attached Documents</strong>
                <div className="flex flex-wrap gap-2">
                  {detailData.proposal.documents.map((d) => (
                    <a
                      key={d._id}
                      href={getDocumentDownloadUrl(d._id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-200 hover:bg-indigo-100"
                    >
                      <Download className="w-3.5 h-3.5" /> {d.originalName}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div>
              <strong className="text-slate-700 block mb-2">Reviewer Evaluations ({detailData.reviews.length})</strong>
              {detailData.reviews.length === 0 ? <p className="text-slate-400">No reviews recorded yet.</p> : (
                <div className="space-y-2">
                  {detailData.reviews.map((rev) => (
                    <div key={rev._id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold text-slate-900">{rev.reviewer?.firstName} {rev.reviewer?.lastName} ({rev.reviewer?.role})</span>
                        <div className="flex items-center gap-2">
                          {rev.score !== undefined && <span className="font-mono font-semibold text-indigo-700">{rev.score}/100</span>}
                          <StatusBadge status={rev.decision} />
                        </div>
                      </div>
                      <p className="text-slate-600">{rev.comments}</p>
                      {rev.recommendations && <p className="text-slate-500 mt-1"><em>Recommendations:</em> {rev.recommendations}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Reviewers Modal */}
      <Modal isOpen={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Proposal Reviewers" size="sm">
        <div className="space-y-3">
          <p className="text-xs text-slate-600">Select reviewers for <strong>{activeProposal?.title}</strong>:</p>
          <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-lg p-3">
            {reviewersList.map((r) => (
              <label key={r._id} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedReviewers.includes(r._id)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedReviewers([...selectedReviewers, r._id]);
                    else setSelectedReviewers(selectedReviewers.filter((id) => id !== r._id));
                  }}
                />
                <span>{r.firstName} {r.lastName} <span className="text-slate-400">({r.role})</span></span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setAssignOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button onClick={handleAssignReviewers} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save Assignment</button>
          </div>
        </div>
      </Modal>

      {/* Submit Review Modal */}
      <Modal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} title="Evaluate Research Proposal">
        <form onSubmit={reviewForm.handleSubmit(onReviewSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Decision</label>
              <select {...reviewForm.register('decision')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Approved">Approved</option>
                <option value="Revision Required">Revision Required</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Score (0-100)</label>
              <input type="number" min="0" max="100" {...reviewForm.register('score')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Detailed Comments *</label>
            <textarea {...reviewForm.register('comments', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Strengths</label>
              <textarea {...reviewForm.register('strengths')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Weaknesses / Gaps</label>
              <textarea {...reviewForm.register('weaknesses')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Recommendations</label>
            <textarea {...reviewForm.register('recommendations')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          {hasRole('admin', 'coordinator') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Coordinator Final Status Override</label>
              <select {...reviewForm.register('finalizeStatus')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="">Use Decision Above</option>
                <option value="Under Review">Keep Under Review</option>
                <option value="Revision Required">Revision Required</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Submit Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
