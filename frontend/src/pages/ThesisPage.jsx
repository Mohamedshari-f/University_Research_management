import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Upload, Download, MessageSquare, UserPlus } from 'lucide-react';
import api, { getDocumentDownloadUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function ThesisPage() {
  const { user, hasRole } = useAuth();
  const [theses, setTheses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [examiners, setExaminers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [activeThesis, setActiveThesis] = useState(null);
  const [selectedExaminers, setSelectedExaminers] = useState([]);
  const [file, setFile] = useState(null);

  const uploadForm = useForm();
  const reviewForm = useForm();

  const fetchTheses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/theses', {
        params: { limit: 50, submissionType: typeFilter },
      });
      setTheses(data.data || []);
    } catch {
      toast.error('Failed to load thesis submissions');
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    fetchTheses();
  }, [fetchTheses]);

  useEffect(() => {
    if (user?.role === 'student') {
      api.get('/projects', { params: { limit: 20 } }).then((r) => setProjects(r.data.data || [])).catch(() => {});
    }
    if (hasRole('admin', 'coordinator')) {
      api.get('/admin/users', { params: { role: 'examiner', limit: 50 } })
        .then((r) => setExaminers(r.data.data || []))
        .catch(() => {});
    }
  }, [user, hasRole]);

  const onUploadSubmit = async (values) => {
    if (!file) return toast.error('Please select a PDF or DOCX file');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('projectId', values.projectId);
      fd.append('submissionType', values.submissionType);
      if (values.chapterNumber) fd.append('chapterNumber', values.chapterNumber);
      fd.append('title', values.title);
      fd.append('abstract', values.abstract || '');

      await api.post('/theses', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Thesis document uploaded');
      setUploadOpen(false);
      setFile(null);
      fetchTheses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
  };

  const onReviewSubmit = async (values) => {
    try {
      await api.post(`/theses/${activeThesis._id}/review`, values);
      toast.success('Review feedback recorded');
      setReviewOpen(false);
      fetchTheses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    }
  };

  const handleAssignExaminers = async () => {
    try {
      await api.post(`/theses/${activeThesis._id}/assign-examiners`, {
        examinerIds: selectedExaminers,
      });
      toast.success('Examiners assigned');
      setAssignOpen(false);
      fetchTheses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Submission',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">
            {r.submissionType} {r.chapterNumber ? `(Ch. ${r.chapterNumber})` : ''} &bull; v{r.version}
          </p>
        </div>
      ),
    },
    { key: 'student', label: 'Student', render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}` },
    { key: 'project', label: 'Project', render: (r) => <span className="text-xs line-clamp-1 max-w-[200px]">{r.project?.title}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'submittedAt', label: 'Date', render: (r) => new Date(r.submittedAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.document?._id && (
            <a
              href={getDocumentDownloadUrl(r.document._id)}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
              title="Download Document"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
          {hasRole('supervisor', 'coordinator', 'admin', 'examiner') && (
            <button
              onClick={() => {
                setActiveThesis(r);
                reviewForm.reset({ decision: 'Approved', comments: '', correctionsList: '' });
                setReviewOpen(true);
              }}
              className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50"
              title="Review / Request Corrections"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
          {hasRole('admin', 'coordinator') && (
            <button
              onClick={() => {
                setActiveThesis(r);
                setSelectedExaminers((r.assignedExaminers || []).map((e) => e._id || e));
                setAssignOpen(true);
              }}
              className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50"
              title="Assign Examiners"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Thesis Submissions"
        subtitle="Upload thesis chapters and final manuscripts with version control, feedback, and examiner routing."
        actions={
          user?.role === 'student' && (
            <button
              onClick={() => {
                uploadForm.reset({ projectId: projects[0]?._id || '', submissionType: 'Chapter', chapterNumber: 1 });
                setUploadOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"
            >
              <Upload className="w-4 h-4" /> Upload Thesis / Chapter
            </button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={theses}
        loading={loading}
        filters={
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Types</option>
            <option value="Chapter">Chapters</option>
            <option value="Final Thesis">Final Thesis</option>
            <option value="Revised Final">Revised Final</option>
          </select>
        }
      />

      <Modal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Thesis Document">
        <form onSubmit={uploadForm.handleSubmit(onUploadSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Research Project *</label>
            <select {...uploadForm.register('projectId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Submission Type</label>
              <select {...uploadForm.register('submissionType')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Chapter">Thesis Chapter</option>
                <option value="Final Thesis">Final Thesis</option>
                <option value="Revised Final">Revised Final</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Chapter # (if Chapter)</label>
              <input type="number" min="1" max="12" {...uploadForm.register('chapterNumber')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Title *</label>
            <input {...uploadForm.register('title', { required: true })} placeholder="e.g., Chapter 3: Methodology" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">File (PDF or DOCX) *</label>
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} className="w-full text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Upload</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} title="Review Thesis Submission">
        <form onSubmit={reviewForm.handleSubmit(onReviewSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Decision</label>
            <select {...reviewForm.register('decision')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Approved">Approved</option>
              <option value="Corrections Required">Corrections Required</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Review Comments *</label>
            <textarea {...reviewForm.register('comments', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Corrections Checklist (one per line)</label>
            <textarea {...reviewForm.register('correctionsList')} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Submit Review</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Thesis Examiners" size="sm">
        <div className="space-y-3">
          <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-lg p-3">
            {examiners.map((ex) => (
              <label key={ex._id} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedExaminers.includes(ex._id)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedExaminers([...selectedExaminers, ex._id]);
                    else setSelectedExaminers(selectedExaminers.filter((id) => id !== ex._id));
                  }}
                />
                <span>{ex.firstName} {ex.lastName} ({ex.email})</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setAssignOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button onClick={handleAssignExaminers} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Assign Examiners</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
