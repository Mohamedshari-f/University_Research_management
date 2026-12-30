import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Camera,
  Trash2,
  LayoutGrid,
  User,
  Briefcase,
  GraduationCap,
  FolderKanban,
  History,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/ui/Avatar';
import StatusBadge from '../components/ui/StatusBadge';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'personal', label: 'Personal Information', icon: User },
  { id: 'professional', label: 'Professional Information', icon: Briefcase },
  { id: 'students', label: 'Assigned Students', icon: GraduationCap },
  { id: 'projects', label: 'Research Projects', icon: FolderKanban },
  { id: 'history', label: 'Supervision History', icon: History },
];

export default function SupervisorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const { cropperState, openCropper, closeCropper } = useImageCropper();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/supervisors/${id}`);
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load supervisor profile');
      navigate('/supervisors');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropper(file, 'avatar', async (croppedFile) => {
      try {
        const fd = new FormData();
        fd.append('file', croppedFile);
        await api.post(`/supervisors/${id}/photo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Supervisor photograph updated');
        fetchDetail();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Photo upload failed');
      }
    });
  };

  const handlePhotoRemove = async () => {
    try {
      await api.delete(`/supervisors/${id}/photo`);
      toast.success('Photograph removed');
      fetchDetail();
    } catch {
      toast.error('Failed to remove photograph');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading supervisor profile...</div>;
  }

  if (!data) return null;

  const { supervisor, assignedStudents, projects, stats, supervisionHistory } = data;
  const u = supervisor.user || {};
  const canEditPhoto = hasRole('admin', 'coordinator') || u._id === user?._id;

  const InfoRow = ({ label, value }) => (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex flex-col sm:flex-row sm:justify-between gap-1">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="text-xs font-semibold text-slate-900">{value || '—'}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/supervisors')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Supervisors
      </button>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative inline-block">
            <Avatar src={u.profileImage} firstName={u.firstName} lastName={u.lastName} size="xl" />
            {canEditPhoto && (
              <label
                className="absolute bottom-0 right-0 p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow cursor-pointer"
                title="Upload / Change Photo"
              >
                <Camera className="w-3.5 h-3.5" />
                <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handlePhotoUpload} />
              </label>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">
                {supervisor.title} {u.firstName} {u.lastName}
              </h1>
              <StatusBadge status={u.accountStatus || (u.isActive ? 'Active' : 'Inactive')} />
              <StatusBadge status={supervisor.employmentStatus || 'Full-Time'} />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              <span className="font-mono font-semibold text-indigo-700">{supervisor.staffId}</span> &bull;{' '}
              {supervisor.academicPosition || 'Faculty'} &bull; {supervisor.department?.name}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{u.email} &bull; {u.phone || 'No phone'}</p>
            {canEditPhoto && u.profileImage && (
              <button
                onClick={handlePhotoRemove}
                className="mt-2 inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline"
              >
                <Trash2 className="w-3 h-3" /> Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Students</p>
            <p className="text-lg font-bold text-indigo-600">{stats?.totalAssignedStudents ?? 0}</p>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Active Projects</p>
            <p className="text-lg font-bold text-slate-900">{stats?.activeProjects ?? 0}</p>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Pending Reviews</p>
            <p className="text-lg font-bold text-amber-600">{stats?.pendingReviews ?? 0}</p>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Workload</p>
            <p className="text-lg font-bold text-emerald-600">{stats?.currentWorkloadPct ?? 0}%</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-1 border-b border-slate-200 bg-white rounded-t-xl px-3 pt-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition ${
                active
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-b-xl border border-t-0 border-slate-200/80 p-6 shadow-sm">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Supervision Metrics</h3>
              <InfoRow label="Total Assigned Students" value={stats?.totalAssignedStudents} />
              <InfoRow label="Max Capacity" value={supervisor.maxStudents} />
              <InfoRow label="Completed Supervisions" value={stats?.completedSupervisions} />
              <InfoRow label="Pending Reviews" value={stats?.pendingReviews} />
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Expertise</h3>
              <InfoRow label="Specialization" value={supervisor.specialization} />
              <InfoRow label="Qualifications" value={supervisor.qualifications} />
              <InfoRow label="Experience" value={`${supervisor.experience ?? 5} years`} />
              <InfoRow label="Research Interests" value={(supervisor.researchInterests || []).join(', ')} />
            </div>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="max-w-2xl">
            <InfoRow label="Full Name" value={`${supervisor.title} ${u.firstName} ${u.lastName}`} />
            <InfoRow label="Email" value={u.email} />
            <InfoRow label="Phone Number" value={u.phone} />
            <InfoRow label="Gender" value={u.gender} />
            <InfoRow label="Address" value={u.address} />
          </div>
        )}

        {activeTab === 'professional' && (
          <div className="max-w-2xl">
            <InfoRow label="Employee / Staff ID" value={supervisor.staffId} />
            <InfoRow label="Faculty" value={supervisor.faculty || supervisor.department?.faculty} />
            <InfoRow label="Department" value={supervisor.department?.name} />
            <InfoRow label="Academic Position" value={supervisor.academicPosition} />
            <InfoRow label="Academic Qualification" value={supervisor.qualifications} />
            <InfoRow label="Specialization" value={supervisor.specialization} />
            <InfoRow label="Research Interests" value={(supervisor.researchInterests || []).join(', ')} />
            <InfoRow label="Years of Experience" value={`${supervisor.experience ?? 5} years`} />
            <InfoRow label="Employment Status" value={supervisor.employmentStatus || 'Full-Time'} />
          </div>
        )}

        {activeTab === 'students' && (
          <div className="space-y-2.5">
            {assignedStudents.length === 0 ? (
              <p className="text-xs text-slate-400">No students assigned yet.</p>
            ) : (
              assignedStudents.map((s) => (
                <div key={s._id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={s.user?.profileImage} firstName={s.user?.firstName} lastName={s.user?.lastName} size="sm" />
                    <div>
                      <Link to={`/students/${s._id}`} className="text-sm font-semibold text-indigo-700 hover:underline">
                        {s.user?.firstName} {s.user?.lastName}
                      </Link>
                      <p className="text-xs text-slate-500">{s.studentId} &bull; {s.program}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.researchStatus} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-2.5">
            {projects.length === 0 ? (
              <p className="text-xs text-slate-400">No research projects assigned.</p>
            ) : (
              projects.map((p) => (
                <div key={p._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Student: {p.student?.user?.firstName} {p.student?.user?.lastName} &bull; Progress: {p.progressPercentage}%
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-5">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Recent Supervision Meetings ({supervisionHistory?.meetings?.length || 0})
              </h4>
              <div className="space-y-2">
                {(supervisionHistory?.meetings || []).map((m) => (
                  <div key={m._id} className="p-3 rounded-lg border border-slate-200 flex justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{m.agenda}</p>
                      <p className="text-slate-500">
                        {m.student?.user?.firstName} {m.student?.user?.lastName} &bull; {new Date(m.scheduledDate).toLocaleString()}
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Progress Reports Reviewed ({supervisionHistory?.progressReports?.length || 0})
              </h4>
              <div className="space-y-2">
                {(supervisionHistory?.progressReports || []).map((r) => (
                  <div key={r._id} className="p-3 rounded-lg border border-slate-200 flex justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{r.periodLabel}</p>
                      <p className="text-slate-500">{r.project?.title}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <ImageCropper
        isOpen={cropperState.isOpen}
        imageSrc={cropperState.imageSrc}
        fileName={cropperState.fileName}
        mimeType={cropperState.mimeType}
        mode={cropperState.mode}
        onClose={closeCropper}
        onSave={cropperState.onSaveCallback}
      />
    </div>
  );
}
