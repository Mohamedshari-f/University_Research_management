import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, CheckSquare } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function DefensesPage() {
  const { hasRole } = useAuth();
  const [defenses, setDefenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [panelUsers, setPanelUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [outcomeOpen, setOutcomeOpen] = useState(false);
  const [activeDefense, setActiveDefense] = useState(null);
  const [selectedPanel, setSelectedPanel] = useState([]);

  const scheduleForm = useForm();
  const outcomeForm = useForm();

  const fetchDefenses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/defenses', { params: { limit: 50 } });
      setDefenses(data.data || []);
    } catch {
      toast.error('Failed to load defense schedules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDefenses();
  }, [fetchDefenses]);

  useEffect(() => {
    if (hasRole('admin', 'coordinator')) {
      api.get('/projects', { params: { limit: 100 } }).then((r) => setProjects(r.data.data || [])).catch(() => {});
      api.get('/admin/users', { params: { limit: 100 } })
        .then((r) => {
          const panel = (r.data.data || []).filter((u) => ['examiner', 'supervisor', 'coordinator'].includes(u.role));
          setPanelUsers(panel);
        })
        .catch(() => {});
    }
  }, [hasRole]);

  const onScheduleSubmit = async (values) => {
    try {
      await api.post('/defenses', {
        ...values,
        panelMembers: selectedPanel.map((uid) => ({
          user: uid,
          panelRole: 'Internal Examiner',
        })),
      });
      toast.success('Thesis defense scheduled');
      setScheduleOpen(false);
      fetchDefenses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule defense');
    }
  };

  const onOutcomeSubmit = async (values) => {
    try {
      await api.put(`/defenses/${activeDefense._id}`, values);
      toast.success('Defense outcome recorded');
      setOutcomeOpen(false);
      fetchDefenses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const columns = [
    { key: 'project', label: 'Research Project', render: (r) => <span className="font-medium text-slate-900">{r.project?.title}</span> },
    { key: 'student', label: 'Candidate', render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}` },
    {
      key: 'date',
      label: 'Date & Time',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold">{new Date(r.defenseDate).toLocaleDateString()}</p>
          <p className="text-slate-500">{r.startTime} {r.endTime ? `- ${r.endTime}` : ''}</p>
        </div>
      ),
    },
    { key: 'venue', label: 'Venue & Mode', render: (r) => `${r.venue} (${r.mode})` },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'outcome', label: 'Outcome', render: (r) => <StatusBadge status={r.outcome} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        hasRole('admin', 'coordinator', 'examiner') && (
          <button
            onClick={() => {
              setActiveDefense(r);
              outcomeForm.reset({
                status: 'Completed',
                outcome: r.outcome === 'Pending' ? 'Passed' : r.outcome,
                finalGrade: r.finalGrade || 'A',
                recommendations: r.recommendations || '',
                minutes: r.minutes || '',
              });
              setOutcomeOpen(true);
            }}
            className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50"
            title="Record Defense Outcome"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Research Defense Management"
        subtitle="Schedule thesis defense sessions, assign examination panels, and record final outcomes."
        actions={
          hasRole('admin', 'coordinator') && (
            <button
              onClick={() => {
                setSelectedPanel([]);
                scheduleForm.reset({ projectId: projects[0]?._id || '', mode: 'In-Person', startTime: '10:00 AM', endTime: '11:30 AM' });
                setScheduleOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Schedule Defense
            </button>
          )
        }
      />

      <DataTable columns={columns} data={defenses} loading={loading} />

      <Modal isOpen={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule Thesis Defense">
        <form onSubmit={scheduleForm.handleSubmit(onScheduleSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Research Project *</label>
            <select {...scheduleForm.register('projectId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Defense Date *</label>
              <input type="date" {...scheduleForm.register('defenseDate', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
              <select {...scheduleForm.register('mode')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="In-Person">In-Person</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Online">Online</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Time *</label>
              <input {...scheduleForm.register('startTime', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
              <input {...scheduleForm.register('endTime')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Venue / Link *</label>
            <input {...scheduleForm.register('venue', { required: true })} placeholder="Senate Hall A or Zoom Link" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Examination Panel Members</label>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2.5 space-y-1.5">
              {panelUsers.map((u) => (
                <label key={u._id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.includes(u._id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedPanel([...selectedPanel, u._id]);
                      else setSelectedPanel(selectedPanel.filter((id) => id !== u._id));
                    }}
                  />
                  <span>{u.firstName} {u.lastName} ({u.role})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Schedule Defense</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={outcomeOpen} onClose={() => setOutcomeOpen(false)} title="Record Defense Outcome">
        <form onSubmit={outcomeForm.handleSubmit(onOutcomeSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Session Status</label>
              <select {...outcomeForm.register('status')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Postponed">Postponed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Examination Outcome</label>
              <select {...outcomeForm.register('outcome')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Pending">Pending</option>
                <option value="Passed">Passed</option>
                <option value="Passed with Corrections">Passed with Corrections</option>
                <option value="Deferred">Deferred</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Final Grade</label>
            <input {...outcomeForm.register('finalGrade')} placeholder="A / A+ / Pass" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Panel Recommendations</label>
            <textarea {...outcomeForm.register('recommendations')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Defense Minutes</label>
            <textarea {...outcomeForm.register('minutes')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOutcomeOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save Outcome</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
