import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import Modal from '../components/ui/Modal';

export default function DepartmentsPage() {
  const { hasRole } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/departments');
      setDepartments(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', code: '', faculty: '', headOfDepartment: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    reset(row);
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/admin/departments/${editing._id}`, values);
        toast.success('Department updated');
      } else {
        await api.post('/admin/departments', values);
        toast.success('Department created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/departments/${id}`);
      toast.success('Department deleted');
      load();
    } catch {
      toast.error('Failed to delete department');
    }
  };

  const columns = [
    { key: 'code', label: 'Code', render: (r) => <span className="font-mono font-semibold text-indigo-700">{r.code}</span> },
    { key: 'name', label: 'Department Name', render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'faculty', label: 'Faculty' },
    { key: 'headOfDepartment', label: 'Head of Dept' },
    { key: 'programs', label: 'Programs', render: (r) => `${r.programs?.length || 0} programs` },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        hasRole('admin') && (
          <div className="flex gap-1.5">
            <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => handleDelete(r._id)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Departments & Academic Programs"
        subtitle="Configure university faculties, research departments, and postgraduate degree programs."
        actions={
          hasRole('admin') && (
            <button onClick={openCreate} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Department
            </button>
          )
        }
      />

      <DataTable columns={columns} data={departments} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'Create Department'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department Name *</label>
              <input {...register('name', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
              <input {...register('code', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Faculty *</label>
              <input {...register('faculty', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Head of Department</label>
              <input {...register('headOfDepartment')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea {...register('description')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
