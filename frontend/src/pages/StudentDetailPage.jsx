import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Camera,
  Trash2,
  User,
  GraduationCap,
  FileText,
  UserCheck,
  FolderArchive,
  Activity,
  LayoutGrid,
  Download,
} from 'lucide-react';
import api, { getDocumentDownloadUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/ui/Avatar';
import StatusBadge from '../components/ui/StatusBadge';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'personal', label: 'Personal Information', icon: User },
  { id: 'academic', label: 'Academic Information', icon: GraduationCap },
  { id: 'research', label: 'Research Details', icon: FileText },
  { id: 'supervisor', label: 'Supervisor', icon: UserCheck },
  { id: 'documents', label: 'Documents', icon: FolderArchive },
  { id: 'activity', label: 'Activity History', icon: Activity },
];

export default function StudentDetailPage() {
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
      const res = await api.get(`/students/${id}`);
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load student profile');
      navigate('/students');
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
        await api.post(`/students/${id}/photo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Student photograph updated');
        fetchDetail();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Photo upload failed');
      }
    });
  };

  const handlePhotoRemove = async () => {
    try {
      await api.delete(`/students/${id}/photo`);
      toast.success('Photograph removed');
      fetchDetail();
    } catch {
      toast.error('Failed to remove photograph');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading student profile...</div>;
  }

  if (!data) return null;

  const { student, history } = data;
  const u = student.user || {};
  const latestProposal = history.proposals?.[0];
  const activeProject = history.projects?.[0];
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
        onClick={() => navigate('/students')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Students
      </button>

      {/* Profile Header Card */}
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
                {u.firstName} {u.lastName}
              </h1>
              <StatusBadge status={student.researchStatus} />
              <StatusBadge status={u.accountStatus || (u.isActive ? 'Active' : 'Inactive')} />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              <span className="font-mono font-semibold text-indigo-700">{student.studentId}</span> &bull;{' '}
              {student.program} &bull; {student.department?.name}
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

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Project Progress</p>
            <p className="text-lg font-bold text-indigo-600">{activeProject?.progressPercentage ?? 0}%</p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] text-slate-500">Academic Level</p>
            <p className="text-sm font-bold text-slate-900 mt-1">{student.academicLevel || 'Master'}</p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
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
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Research Summary</h3>
              <InfoRow label="Research Title" value={activeProject?.title || latestProposal?.title || 'Not started'} />
              <InfoRow label="Proposal Status" value={latestProposal?.status || 'No proposal'} />
              <InfoRow label="Project Status" value={activeProject?.status || 'No active project'} />
              <InfoRow label="Thesis Submissions" value={`${history.submissions?.length || 0} submission(s)`} />
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Academic Summary</h3>
              <InfoRow label="Faculty" value={student.faculty || student.department?.faculty} />
              <InfoRow label="Department" value={student.department?.name} />
              <InfoRow label="Program" value={student.program} />
              <InfoRow label="Academic Status" value={student.academicStatus || 'Active'} />
            </div>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="max-w-2xl">
            <InfoRow label="Full Name" value={`${u.firstName} ${u.lastName}`} />
            <InfoRow label="Student ID" value={student.studentId} />
            <InfoRow label="Gender" value={u.gender} />
            <InfoRow label="Date of Birth" value={u.dateOfBirth ? new Date(u.dateOfBirth).toLocaleDateString() : ''} />
            <InfoRow label="Email Address" value={u.email} />
            <InfoRow label="Phone Number" value={u.phone} />
            <InfoRow label="Address" value={u.address} />
            <InfoRow label="Nationality" value={u.nationality} />
          </div>
        )}

        {activeTab === 'academic' && (
          <div className="max-w-2xl">
            <InfoRow label="Faculty" value={student.faculty || student.department?.faculty} />
            <InfoRow label="Department" value={student.department?.name} />
            <InfoRow label="Academic Program" value={student.program} />
            <InfoRow label="Academic Level" value={student.academicLevel || 'Master'} />
            <InfoRow label="Academic Year" value={student.academicYear} />
            <InfoRow
              label="Enrollment Date"
              value={student.enrollmentDate ? new Date(student.enrollmentDate).toLocaleDateString() : ''}
            />
            <InfoRow label="Academic Status" value={student.academicStatus || 'Active'} />
            <InfoRow label="Research Status" value={student.researchStatus} />
            <InfoRow label="GPA" value={student.gpa ?? '—'} />
          </div>
        )}

        {activeTab === 'research' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Research Proposals ({history.proposals?.length || 0})
              </h4>
              {history.proposals?.length === 0 ? (
                <p className="text-xs text-slate-400">No research proposals submitted yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {history.proposals.map((p) => (
                    <div key={p._id} className="p-4 rounded-xl border border-slate-200">
                      <div className="flex justify-between items-start gap-2">
                        <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5">{p.abstract}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Thesis Submissions ({history.submissions?.length || 0})
              </h4>
              {history.submissions?.length === 0 ? (
                <p className="text-xs text-slate-400">No thesis submissions yet.</p>
              ) : (
                <div className="space-y-2">
                  {history.submissions.map((s) => (
                    <div key={s._id} className="p-3 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{s.title}</p>
                        <p className="text-slate-500">{s.submissionType} &bull; v{s.version}</p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'supervisor' && (
          <div>
            {student.assignedSupervisor ? (
              <div className="flex items-start gap-4 p-5 rounded-xl bg-slate-50 border border-slate-200 max-w-xl">
                <Avatar
                  src={student.assignedSupervisor.user?.profileImage}
                  firstName={student.assignedSupervisor.user?.firstName}
                  lastName={student.assignedSupervisor.user?.lastName}
                  size="lg"
                />
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-slate-900">
                    {student.assignedSupervisor.title} {student.assignedSupervisor.user?.firstName}{' '}
                    {student.assignedSupervisor.user?.lastName}
                  </p>
                  <p className="text-slate-600">{student.assignedSupervisor.specialization}</p>
                  <p className="text-slate-500">{student.assignedSupervisor.qualifications}</p>
                  <p className="text-slate-500 pt-1">
                    {student.assignedSupervisor.user?.email} &bull; {student.assignedSupervisor.user?.phone || 'No phone'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No supervisor has been assigned to this student yet.</p>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-2">
            {(history.documents || []).length === 0 ? (
              <p className="text-xs text-slate-400">No documents uploaded by this student.</p>
            ) : (
              history.documents.map((d) => (
                <div key={d._id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{d.title}</p>
                    <p className="text-slate-500">{d.category} &bull; {d.originalName}</p>
                  </div>
                  <a
                    href={getDocumentDownloadUrl(d._id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-2">
            {(history.activityLogs || []).length === 0 ? (
              <p className="text-xs text-slate-400">No recorded activity logs.</p>
            ) : (
              history.activityLogs.map((log) => (
                <div key={log._id} className="p-3 rounded-lg border border-slate-100 flex justify-between text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{log.details || log.action}</p>
                    <p className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                  <StatusBadge status={log.resource} />
                </div>
              ))
            )}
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
