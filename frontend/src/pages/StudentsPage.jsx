import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Avatar from '../components/ui/Avatar';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

export default function StudentsPage() {
  const { hasRole } = useAuth();
  const { cropperState, openCropper, closeCropper } = useImageCropper();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/students', {
        params: { page, limit: 10, search, department: deptFilter, researchStatus: statusFilter },
      });
      setStudents(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, statusFilter]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    api.get('/admin/departments').then((res) => setDepartments(res.data.data || [])).catch(() => {});
  }, []);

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
      nationality: '',
      address: '',
      studentId: '',
      department: departments[0]?._id || '',
      faculty: departments[0]?.faculty || '',
      program: 'MSc Computer Science',
      academicLevel: 'Master',
      academicYear: '2026/2027',
      gpa: '',
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setPhotoFile(null);
    reset({
      firstName: row.user?.firstName,
      lastName: row.user?.lastName,
      email: row.user?.email,
      phone: row.user?.phone,
      gender: row.user?.gender || '',
      nationality: row.user?.nationality || '',
      address: row.user?.address || '',
      studentId: row.studentId,
      department: row.department?._id || '',
      faculty: row.faculty || row.department?.faculty || '',
      program: row.program,
      academicLevel: row.academicLevel || 'Master',
      academicYear: row.academicYear,
      academicStatus: row.academicStatus || 'Active',
      researchStatus: row.researchStatus,
      gpa: row.gpa || '',
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      let saved;
      if (editing) {
        const res = await api.put(`/students/${editing._id}`, values);
        saved = res.data.data;
        toast.success('Student record updated');
      } else {
        const res = await api.post('/students', values);
        saved = res.data.data;
        toast.success('Student registered successfully');
      }
      if (photoFile && saved?._id) {
        const fd = new FormData();
        fd.append('file', photoFile);
        await api.post(`/students/${saved._id}/photo`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setFormOpen(false);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDeactivate = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/students/${deleteTarget._id}`);
      toast.success('Student account deactivated');
      setDeleteTarget(null);
      fetchStudents();
    } catch {
      toast.error('Action failed');
    }
  };

  const columns = [
    { key: 'studentId', label: 'Student ID', render: (r) => <span className="font-mono text-xs font-semibold text-indigo-700">{r.studentId}</span> },
    {
      key: 'name',
      label: 'Student',
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar src={r.user?.profileImage} firstName={r.user?.firstName} lastName={r.user?.lastName} size="sm" />
          <div>
            <p className="font-medium text-slate-900">{r.user?.firstName} {r.user?.lastName}</p>
            <p className="text-xs text-slate-500">{r.user?.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department', render: (r) => r.department?.code || '—' },
    { key: 'program', label: 'Program' },
    { key: 'academicYear', label: 'Year' },
    {
      key: 'supervisor',
      label: 'Supervisor',
      render: (r) =>
        r.assignedSupervisor ? (
          <span className="text-xs text-slate-700">
            {r.assignedSupervisor.title} {r.assignedSupervisor.user?.firstName} {r.assignedSupervisor.user?.lastName}
          </span>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        ),
    },
    { key: 'researchStatus', label: 'Research Status', render: (r) => <StatusBadge status={r.researchStatus} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(`/students/${r._id}`)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
            title="View Full Profile"
          >
            <Eye className="w-4 h-4" />
          </button>
          {hasRole('admin', 'coordinator') && (
            <>
              <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50" title="Edit">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => setDeleteTarget(r)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50" title="Deactivate / Delete">
                <Trash2 className="w-4 h-4" />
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
        title="Student Management"
        subtitle="Manage graduate student profiles, academic programs, and research lifecycle status."
        actions={
          hasRole('admin', 'coordinator') && (
            <button
              onClick={openCreate}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Register Student
            </button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by ID, name, or program..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <>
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
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">All Statuses</option>
              {['Not Started', 'Proposal Stage', 'In Progress', 'Thesis Submitted', 'Defense Scheduled', 'Completed'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </>
        }
      />

      {/* Register / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Student Record' : 'Register New Student'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">First Name *</label>
            <input {...register('firstName', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            {errors.firstName && <p className="text-xs text-rose-600 mt-1">{errors.firstName.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Last Name *</label>
            <input {...register('lastName', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          {!editing && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input type="email" {...register('email', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password</label>
                <input type="text" {...register('password')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Student ID *</label>
            <input {...register('studentId', { required: 'Required' })} placeholder="PG-2026-010" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Department *</label>
            <select {...register('department', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Academic Program *</label>
            <input {...register('program', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year *</label>
            <input {...register('academicYear', { required: 'Required' })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input {...register('phone')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
            <select {...register('gender')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nationality</label>
            <input {...register('nationality')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Academic Level</label>
            <select {...register('academicLevel')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {['Undergraduate', 'Master', 'PhD', 'Diploma'].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GPA</label>
            <input type="number" step="0.01" min="0" max="4" {...register('gpa')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input {...register('address')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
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
          {editing && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Academic Status</label>
                <select {...register('academicStatus')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                  {['Active', 'On Leave', 'Graduated', 'Suspended'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Research Status</label>
                <select {...register('researchStatus')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                  {['Not Started', 'Proposal Stage', 'In Progress', 'Thesis Submitted', 'Defense Scheduled', 'Completed'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              {isSubmitting ? 'Saving...' : editing ? 'Update Student' : 'Register Student'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeactivate}
        title="Deactivate Student Account"
        message={`Are you sure you want to deactivate ${deleteTarget?.user?.firstName} ${deleteTarget?.user?.lastName} (${deleteTarget?.studentId})?`}
        confirmText="Deactivate"
        danger
      />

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
