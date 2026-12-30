import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, MessageSquare, Calendar, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function SupervisionPage() {
  const { user, hasRole } = useAuth();
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reportModal, setReportModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [meetingModal, setMeetingModal] = useState(false);
  const [notesModal, setNotesModal] = useState(false);
  const [activeItem, setActiveItem] = useState(null);

  const reportForm = useForm();
  const reviewForm = useForm();
  const meetingForm = useForm();
  const notesForm = useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, meetRes, projRes] = await Promise.all([
        api.get('/supervision/progress-reports', { params: { limit: 50 } }),
        api.get('/supervision/meetings', { params: { limit: 50 } }),
        api.get('/projects', { params: { limit: 50 } }),
      ]);
      setReports(repRes.data.data || []);
      setMeetings(meetRes.data.data || []);
      setProjects(projRes.data.data || []);
    } catch {
      toast.error('Failed to load supervision records');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const submitReport = async (values) => {
    try {
      await api.post('/supervision/progress-reports', values);
      toast.success('Progress report submitted');
      setReportModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    }
  };

  const submitReview = async (values) => {
    try {
      await api.put(`/supervision/progress-reports/${activeItem._id}/review`, values);
      toast.success('Feedback recorded');
      setReviewModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save feedback');
    }
  };

  const scheduleMeeting = async (values) => {
    try {
      await api.post('/supervision/meetings', values);
      toast.success('Supervision meeting scheduled');
      setMeetingModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule meeting');
    }
  };

  const saveMeetingNotes = async (values) => {
    try {
      await api.put(`/supervision/meetings/${activeItem._id}`, values);
      toast.success('Meeting record updated');
      setNotesModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update meeting');
    }
  };

  const reportColumns = [
    { key: 'periodLabel', label: 'Period', render: (r) => <span className="font-medium text-slate-900">{r.periodLabel}</span> },
    { key: 'project', label: 'Project', render: (r) => <span className="text-xs">{r.project?.title}</span> },
    { key: 'student', label: 'Student', render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}` },
    { key: 'reportType', label: 'Type' },
    { key: 'completionPercentage', label: 'Completion', render: (r) => `${r.completionPercentage}%` },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        hasRole('supervisor', 'coordinator', 'admin') && (
          <button
            onClick={() => {
              setActiveItem(r);
              reviewForm.reset({
                supervisorFeedback: r.supervisorFeedback || '',
                recommendations: r.recommendations || '',
                status: 'Reviewed',
              });
              setReviewModal(true);
            }}
            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
            title="Review & Feedback"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        ),
    },
  ];

  const meetingColumns = [
    { key: 'agenda', label: 'Agenda', render: (r) => <span className="font-medium text-slate-900">{r.agenda}</span> },
    { key: 'student', label: 'Student', render: (r) => `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}` },
    { key: 'scheduledDate', label: 'Date & Time', render: (r) => new Date(r.scheduledDate).toLocaleString() },
    { key: 'mode', label: 'Mode', render: (r) => `${r.mode} (${r.durationMinutes}m)` },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button
          onClick={() => {
            setActiveItem(r);
            notesForm.reset({
              status: r.status,
              notes: r.notes || '',
              actionItems: (r.actionItems || []).join('\n'),
            });
            setNotesModal(true);
          }}
          className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50"
          title="Record Notes"
        >
          <CheckCircle2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Progress & Supervision"
        subtitle="Submit periodic research progress reports, record supervisor feedback, and manage supervision meetings."
        actions={
          <div className="flex gap-2">
            {user?.role === 'student' && (
              <button
                onClick={() => {
                  reportForm.reset({ projectId: projects[0]?._id || '', reportType: 'Monthly', completionPercentage: 50 });
                  setReportModal(true);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Submit Progress Report
              </button>
            )}
            {hasRole('supervisor', 'student', 'coordinator') && (
              <button
                onClick={() => {
                  meetingForm.reset({ projectId: projects[0]?._id || '', mode: 'Online', durationMinutes: 45 });
                  setMeetingModal(true);
                }}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" /> Schedule Meeting
              </button>
            )}
          </div>
        }
      />

      <div className="flex gap-2 mb-4 border-b border-slate-200">
        <button
          onClick={() => setTab('reports')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            tab === 'reports' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Progress Reports ({reports.length})
        </button>
        <button
          onClick={() => setTab('meetings')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            tab === 'meetings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Supervision Meetings ({meetings.length})
        </button>
      </div>

      {tab === 'reports' ? (
        <DataTable columns={reportColumns} data={reports} loading={loading} />
      ) : (
        <DataTable columns={meetingColumns} data={meetings} loading={loading} />
      )}

      {/* Submit Progress Report Modal */}
      <Modal isOpen={reportModal} onClose={() => setReportModal(false)} title="Submit Research Progress Report">
        <form onSubmit={reportForm.handleSubmit(submitReport)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Research Project *</label>
              <select {...reportForm.register('projectId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Report Type</label>
              <select {...reportForm.register('reportType')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Milestone">Milestone</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Period Label *</label>
              <input {...reportForm.register('periodLabel', { required: true })} placeholder="e.g., Month 2 - Prototype" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Completion %</label>
              <input type="number" min="0" max="100" {...reportForm.register('completionPercentage')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Summary *</label>
            <textarea {...reportForm.register('summary', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Challenges Faced</label>
            <textarea {...reportForm.register('challenges')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Next Steps</label>
            <textarea {...reportForm.register('nextSteps')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportModal(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Submit Report</button>
          </div>
        </form>
      </Modal>

      {/* Review Progress Report Modal */}
      <Modal isOpen={reviewModal} onClose={() => setReviewModal(false)} title="Review Progress Report">
        {activeItem && (
          <form onSubmit={reviewForm.handleSubmit(submitReview)} className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <p><strong>Summary:</strong> {activeItem.summary}</p>
              {activeItem.challenges && <p><strong>Challenges:</strong> {activeItem.challenges}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supervisor Feedback *</label>
              <textarea {...reviewForm.register('supervisorFeedback', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Recommendations</label>
              <textarea {...reviewForm.register('recommendations')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select {...reviewForm.register('status')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Reviewed">Reviewed</option>
                <option value="Needs Attention">Needs Attention</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewModal(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save Feedback</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Schedule Meeting Modal */}
      <Modal isOpen={meetingModal} onClose={() => setMeetingModal(false)} title="Schedule Supervision Meeting">
        <form onSubmit={meetingForm.handleSubmit(scheduleMeeting)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Research Project *</label>
            <select {...meetingForm.register('projectId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date & Time *</label>
              <input type="datetime-local" {...meetingForm.register('scheduledDate', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
              <select {...meetingForm.register('mode')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Online">Online</option>
                <option value="In-Person">In-Person</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Location or Meeting Link</label>
            <input {...meetingForm.register('locationOrLink')} placeholder="Room 302 or Zoom/Meet link" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Agenda *</label>
            <textarea {...meetingForm.register('agenda', { required: true })} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMeetingModal(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Schedule</button>
          </div>
        </form>
      </Modal>

      {/* Supervision Notes Modal */}
      <Modal isOpen={notesModal} onClose={() => setNotesModal(false)} title="Supervision Meeting Notes">
        <form onSubmit={notesForm.handleSubmit(saveMeetingNotes)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select {...notesForm.register('status')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Supervision Notes</label>
            <textarea {...notesForm.register('notes')} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Action Items (one per line)</label>
            <textarea {...notesForm.register('actionItems')} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNotesModal(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save Notes</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
