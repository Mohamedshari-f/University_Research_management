import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, UserPlus, Eye, Pencil, Power } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import Avatar from '../components/ui/Avatar';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

export default function SupervisorsPage() {
  const { hasRole } = useAuth();
  const { cropperState, openCropper, closeCropper } = useImageCropper();
  const navigate = useNavigate();
  const [supervisors, setSupervisors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedSup, setSelectedSup] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const assignForm = useForm();

  const fetchSupervisors = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/supervisors', {
        params: { page, limit: 10, search, department: deptFilter },
      });
      setSupervisors(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load supervisors');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter]);

  useEffect(() => {
    fetchSupervisors();
  }, [fetchSupervisors]);

  useEffect(() => {
    api.get('/admin/departments').then((res) => setDepartments(res.data.data || [])).catch(() => {});
    if (hasRole('admin', 'coordinator')) {
      api.get('/students', { params: { limit: 100 } }).then((res) => setStudents(res.data.data || [])).catch(() => {});
    }
  }, [hasRole]);

  const openCreate = () => {
    setEditing(null);
    setPhotoFile(null);
    reset({
      firstName: '',
      lastName: '',
      email: '',
      password: 'Password@123',
      phone: '',
      gender: '',
      address: '',
      staffId: '',
      department: departments[0]?._id || '',
      title: 'Dr.',
      academicPosition: 'Senior Lecturer',
      qualifications: 'PhD',
      specialization: '',
      researchInterests: '',
      experience: 5,
      employmentStatus: 'Full-Time',
      maxStudents: 8,
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setPhotoFile(null);
    reset({
      firstName: row.user?.firstName,
      lastName: row.user?.lastName,
      phone: row.user?.phone,
      gender: row.user?.gender || '',
      address: row.user?.address || '',
      department: row.department?._id || '',
      title: row.title,
      academicPosition: row.academicPosition || 'Senior Lecturer',
      qualifications: row.qualifications,
      specialization: row.specialization,
      researchInterests: (row.researchInterests || []).join(', '),
      experience: row.experience ?? 5,
      employmentStatus: row.employmentStatus || 'Full-Time',
      maxStudents: row.maxStudents,
      isAvailable: row.isAvailable,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      let saved;
      if (editing) {
        const res = await api.put(`/supervisors/${editing._id}`, values);
        saved = res.data.data;
        toast.success('Supervisor updated');
      } else {
        const res = await api.post('/supervisors', values);
        saved = res.data.data;
        toast.success('Supervisor registered');
      }
      if (photoFile && saved?._id) {
        const fd = new FormData();
        fd.append('file', photoFile);
        await api.post(`/supervisors/${saved._id}/photo`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setFormOpen(false);
      fetchSupervisors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const toggleStatus = async (sup) => {
    try {
      const { data } = await api.patch(`/supervisors/${sup._id}/toggle-status`);
      toast.success(data.message);
      fetchSupervisors();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const openAssign = (sup) => {
    setSelectedSup(sup);
    assignForm.reset({ studentId: students[0]?._id || '', role: 'Primary', notes: '' });
    setAssignOpen(true);
  };

  const onAssignSubmit = async (values) => {
    try {
      await api.post('/supervisors/assign', {
        ...values,
        supervisorId: selectedSup._id,
      });
      toast.success('Student assigned to supervisor');
      setAssignOpen(false);
      fetchSupervisors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    }
  };

  const viewDetails = async (sup) => {
    try {
      const { data } = await api.get(`/supervisors/${sup._id}`);
      setDetailData(data.data);
      setDetailOpen(true);
    } catch {
      toast.error('Failed to load supervisor details');
    }
  };

  const columns = [
    { key: 'staffId', label: 'Staff ID', render: (r) => <span className="font-mono text-xs font-semibold text-indigo-700">{r.staffId}</span> },
    {
      key: 'name',
      label: 'Supervisor',
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar src={r.user?.profileImage} firstName={r.user?.firstName} lastName={r.user?.lastName} size="sm" />
          <div>
            <p className="font-medium text-slate-900">{r.title} {r.user?.firstName} {r.user?.lastName}</p>
            <p className="text-xs text-slate-500">{r.user?.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department', render: (r) => r.department?.code || '—' },
    { key: 'specialization', label: 'Specialization' },
    {
      key: 'workload',
      label: 'Workload',
      render: (r) => {
        const count = r.assignedStudentsCount || 0;
        const pct = Math.min(100, Math.round((count / (r.maxStudents || 8)) * 100));
        return (
          <div className="w-32">
            <div className="flex justify-between text-xs mb-1">
              <span>{count} / {r.maxStudents}</span>
              <span className="text-slate-400">{pct}%</span>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${pct >= 90 ? 'bg-rose-500' : 'bg-indigo-600'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    { key: 'isAvailable', label: 'Availability', render: (r) => <StatusBadge status={r.isAvailable ? 'Active' : 'On Hold'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(`/supervisors/${r._id}`)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
            title="View Full Profile"
          >
            <Eye className="w-4 h-4" />
          </button>
          {hasRole('admin', 'coordinator') && (
            <>
              <button onClick={() => openAssign(r)} className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50" title="Assign Student">
                <UserPlus className="w-4 h-4" />
              </button>
              <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50" title="Edit">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => toggleStatus(r)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50" title="Activate / Deactivate">
                <Power className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Supervisor Management"
        subtitle="Manage faculty supervisors, research specializations, and student supervision workload."
        actions={
          hasRole('admin', 'coordinator') && (
            <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> Register Supervisor
            </button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={supervisors}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by name, staff ID, or specialization..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select
            value={deptFilter}
            onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </select>
        }
      />

      {/* Register / Edit Modal */}
      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Supervisor' : 'Register Supervisor'}>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <select {...register('title')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {['Prof.', 'Assoc. Prof.', 'Asst. Prof.', 'Dr.', 'Mr.', 'Ms.'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Staff ID *</label>
            <input {...register('staffId', { required: !editing })} disabled={!!editing} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">First Name *</label>
            <input {...register('firstName', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Last Name *</label>
            <input {...register('lastName', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          {!editing && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input type="email" {...register('email', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password</label>
                <input {...register('password')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Department *</label>
            <select {...register('department', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Max Students</label>
            <input type="number" min="1" max="30" {...register('maxStudents')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Academic Position</label>
            <input {...register('academicPosition')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Years of Experience</label>
            <input type="number" min="0" max="60" {...register('experience')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Employment Status</label>
            <select {...register('employmentStatus')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {['Full-Time', 'Part-Time', 'Visiting', 'On Leave', 'Inactive'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input {...register('phone')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Qualifications *</label>
            <input {...register('qualifications', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Specialization *</label>
            <input {...register('specialization', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Research Interests (comma-separated)</label>
            <input {...register('researchInterests')} placeholder="AI, Cloud Security, IoT" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Profile Photograph (JPG, PNG, WEBP)</label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) openCropper(f, 'avatar', (cropped) => setPhotoFile(cropped));
              }}
              className="w-full text-xs"
            />
            {photoFile && (
              <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                Cropped photo ready: {photoFile.name}
              </p>
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              {isSubmitting ? 'Saving...' : 'Save Supervisor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Student Modal */}
      <Modal isOpen={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Student to Supervisor" size="sm">
        <form onSubmit={assignForm.handleSubmit(onAssignSubmit)} className="space-y-4">
          <p className="text-xs text-slate-600">
            Assigning student to <strong>{selectedSup?.title} {selectedSup?.user?.firstName} {selectedSup?.user?.lastName}</strong>
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Student</label>
            <select {...assignForm.register('studentId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {students.map((s) => (
                <option key={s._id} value={s._id}>{s.studentId} — {s.user?.firstName} {s.user?.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Supervision Role</label>
            <select {...assignForm.register('role')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Primary">Primary Supervisor</option>
              <option value="Co-Supervisor">Co-Supervisor</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Notes</label>
            <textarea {...assignForm.register('notes')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Assign</button>
          </div>
        </form>
      </Modal>

      {/* Supervisor Detail Modal */}
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} title="Supervisor Workload & Projects" size="lg">
        {detailData && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="font-semibold text-sm text-slate-900">
                {detailData.supervisor.title} {detailData.supervisor.user?.firstName} {detailData.supervisor.user?.lastName}
              </p>
              <p className="text-slate-600 mt-1">{detailData.supervisor.qualifications} &bull; {detailData.supervisor.specialization}</p>
            </div>
            <div>
              <h4 className="font-semibold uppercase tracking-wider text-slate-500 mb-2">Assigned Students ({detailData.assignedStudents.length})</h4>
              <div className="space-y-1.5">
                {detailData.assignedStudents.map((s) => (
                  <div key={s._id} className="p-2.5 border border-slate-200 rounded-lg flex justify-between">
                    <span>{s.studentId} — {s.user?.firstName} {s.user?.lastName}</span>
                    <StatusBadge status={s.researchStatus} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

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
