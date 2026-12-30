import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Power, Pencil } from 'lucide-react';
import api from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: { page, limit: 10, search, role: roleFilter },
      });
      setUsers(data.data || []);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load user accounts');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    api.get('/admin/departments').then((r) => setDepartments(r.data.data || [])).catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({
      firstName: '',
      lastName: '',
      email: '',
      password: 'Password@123',
      role: 'coordinator',
      department: departments[0]?._id || '',
      phone: '',
    });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    reset({
      firstName: row.firstName,
      lastName: row.lastName,
      role: row.role,
      department: row.department?._id || '',
      phone: row.phone || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/admin/users/${editing._id}`, values);
        toast.success('User updated');
      } else {
        await api.post('/admin/users', values);
        toast.success('User account created');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const toggleStatus = async (row) => {
    try {
      await api.patch(`/admin/users/${row._id}/toggle-status`);
      toast.success(`Account ${row.isActive ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.firstName} {r.lastName}</p>
          <p className="text-xs text-slate-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'role', label: 'Role', render: (r) => <span className="capitalize font-medium text-indigo-700">{r.role}</span> },
    { key: 'department', label: 'Department', render: (r) => r.department?.code || '—' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.isActive ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex gap-1.5">
          <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50" title="Edit">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={() => toggleStatus(r)} className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50" title="Activate / Deactivate">
            <Power className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User Account Management"
        subtitle="Create, update, activate, deactivate, and assign roles to university system accounts."
        actions={
          <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create User
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search name or email..."
        pagination={pagination}
        onPageChange={setPage}
        filters={
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg">
            <option value="">All Roles</option>
            {['admin', 'coordinator', 'student', 'supervisor', 'examiner'].map((r) => (
              <option key={r} value={r}>{r.toUpperCase()}</option>
            ))}
          </select>
        }
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User Account' : 'Create User Account'}>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <input {...register('password')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
            <select {...register('role', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {['admin', 'coordinator', 'student', 'supervisor', 'examiner'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
            <select {...register('department')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="">None</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
