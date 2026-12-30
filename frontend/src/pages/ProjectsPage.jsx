import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Eye, CheckCircle2, Circle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function ProjectsPage() {
  const { hasRole } = useAuth();
  const [projects, setProjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const milestoneForm = useForm();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects', {
        params: { page, limit: 10, search, status: statusFilter },
      });
      setProjects(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load research projects');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (hasRole('admin', 'coordinator')) {
      api.get('/students', { params: { limit: 100 } }).then((r) => setStudents(r.data.data || [])).catch(() => {});
      api.get('/supervisors', { params: { limit: 100 } }).then((r) => setSupervisors(r.data.data || [])).catch(() => {});
      api.get('/proposals', { params: { limit: 100, status: 'Approved' } }).then((r) => setProposals(r.data.data || [])).catch(() => {});
    }
  }, [hasRole]);

  const openCreate = () => {
    reset({
      title: '',
      description: '',
      studentId: students[0]?._id || '',
      supervisorId: supervisors[0]?._id || '',
      proposalId: '',
      expectedEndDate: new Date(Date.now() + 120 * 86400000).toISOString().split('T')[0],
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      await api.post('/projects', values);
      toast.success('Research project created');
      setFormOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    }
  };

  const openDetails = async (row) => {
    try {
      const { data } = await api.get(`/projects/${row._id}`);
      setDetailData(data.data);
      setDetailOpen(true);
    } catch {
      toast.error('Failed to load project details');
    }
  };

  const addMilestone = async (values) => {
    try {
      await api.post(`/projects/${detailData.project._id}/milestones`, values);
      toast.success('Milestone added');
      milestoneForm.reset();
      openDetails(detailData.project);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add milestone');
    }
  };

  const toggleMilestone = async (m) => {
    const nextStatus = m.status === 'Completed' ? 'In Progress' : 'Completed';
    try {
      await api.put(`/projects/${detailData.project._id}/milestones/${m._id}`, { status: nextStatus });
      openDetails(detailData.project);
      fetchProjects();
    } catch {
      toast.error('Failed to update milestone');
    }
  };

  const updateProjectStatus = async (status) => {
    try {
      await api.put(`/projects/${detailData.project._id}`, { status });
      toast.success(`Project marked as ${status}`);
      openDetails(detailData.project);
      fetchProjects();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Project Title',
      render: (r) => (
        <div className="max-w-xs">
          <p className="font-medium text-slate-900 truncate">{r.title}</p>
          <p className="text-xs text-slate-500">{r.department?.code}</p>
        </div>
      ),
    },
    {
      key: 'student',
      label: 'Student',
      render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}`,
    },
    {
      key: 'supervisor',
      label: 'Supervisor',
      render: (r) => `${r.supervisor?.title || ''} ${r.supervisor?.user?.firstName || ''} ${r.supervisor?.user?.lastName || ''}`,
    },
    {
      key: 'progress',
      label: 'Progress',
      render: (r) => (
        <div className="w-28">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium">{r.progressPercentage}%</span>
          </div>
          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${r.progressPercentage}%` }} />
          </div>
        </div>
      ),
    },
    {
      key: 'expectedEndDate',
      label: 'Target Date',
      render: (r) => new Date(r.expectedEndDate).toLocaleDateString(),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button onClick={() => openDetails(r)} className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50" title="View & Milestones">
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Research Projects & Milestones"
        subtitle="Track active graduate research projects, timelines, and milestone completion."
        actions={
          hasRole('admin', 'coordinator') && (
            <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> New Project
            </button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={projects}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search project title..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Statuses</option>
            {['Active', 'On Hold', 'Thesis Review', 'Defense Stage', 'Completed'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title="Create Research Project">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project Title *</label>
            <input {...register('title', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <textarea {...register('description', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Student *</label>
              <select {...register('studentId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                {students.map((s) => <option key={s._id} value={s._id}>{s.studentId} — {s.user?.firstName} {s.user?.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supervisor *</label>
              <select {...register('supervisorId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                {supervisors.map((s) => <option key={s._id} value={s._id}>{s.title} {s.user?.firstName} {s.user?.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Approved Proposal (Optional)</label>
              <select {...register('proposalId')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="">None</option>
                {proposals.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expected End Date *</label>
              <input type="date" {...register('expectedEndDate', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Create Project</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} title="Project Milestones & Lifecycle" size="xl">
        {detailData && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{detailData.project.title}</h3>
                <p className="text-slate-600 mt-1">{detailData.project.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={detailData.project.status} />
                {hasRole('admin', 'coordinator', 'supervisor') && (
                  <select
                    value={detailData.project.status}
                    onChange={(e) => updateProjectStatus(e.target.value)}
                    className="px-2 py-1 border border-slate-300 rounded-md text-xs"
                  >
                    {['Active', 'On Hold', 'Thesis Review', 'Defense Stage', 'Completed'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Project Milestones ({detailData.milestones.length})
              </h4>
              <div className="space-y-2">
                {detailData.milestones.map((m) => (
                  <div key={m._id} className="p-3 border border-slate-200 rounded-lg flex items-center justify-between gap-3">
                    <button onClick={() => toggleMilestone(m)} className="flex items-center gap-2.5 text-left">
                      {m.status === 'Completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div>
                        <p className={`font-medium ${m.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {m.title}
                        </p>
                        {m.description && <p className="text-slate-500">{m.description}</p>}
                      </div>
                    </button>
                    <div className="text-right shrink-0">
                      <StatusBadge status={m.status} />
                      <p className="text-[11px] text-slate-400 mt-1">Due: {new Date(m.dueDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {hasRole('admin', 'coordinator', 'supervisor') && (
              <form onSubmit={milestoneForm.handleSubmit(addMilestone)} className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input {...milestoneForm.register('title', { required: true })} placeholder="New milestone title..." className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
                <input type="date" {...milestoneForm.register('dueDate', { required: true })} className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
                <button type="submit" className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700">
                  + Add Milestone
                </button>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
