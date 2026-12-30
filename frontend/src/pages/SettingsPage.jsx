import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Save, Building2, Palette, Settings as SettingsIcon, Upload, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useUniversity } from '../context/UniversityContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

export default function SettingsPage() {
  const { university, refreshUniversity, getAssetUrl } = useUniversity();
  const { cropperState, openCropper, closeCropper } = useImageCropper();
  const [tab, setTab] = useState('university');
  const [settings, setSettings] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const uniForm = useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [setRes, logRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/activity-logs', { params: { limit: 20 } }),
      ]);
      setSettings(setRes.data.data || []);
      setLogs(logRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (university) {
      uniForm.reset({
        universityName: university.universityName || '',
        shortName: university.shortName || '',
        motto: university.motto || '',
        description: university.description || '',
        email: university.email || '',
        phone: university.phone || '',
        website: university.website || '',
        address: university.address || '',
        country: university.country || '',
        city: university.city || '',
        primaryColor: university.primaryColor || '#4f46e5',
        secondaryColor: university.secondaryColor || '#0f172a',
        accentColor: university.accentColor || '#10b981',
      });
    }
  }, [university, uniForm]);

  const saveUniversityInfo = async (values) => {
    try {
      await api.put('/university', values);
      await refreshUniversity();
      toast.success('University information & branding updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update university settings');
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropper(file, 'logo', async (croppedFile) => {
      try {
        const fd = new FormData();
        fd.append('file', croppedFile);
        await api.post('/university/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        await refreshUniversity();
        toast.success('University logo updated');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Logo upload failed');
      }
    });
  };

  const handleLogoRemove = async () => {
    try {
      await api.delete('/university/logo');
      await refreshUniversity();
      toast.success('University logo removed');
    } catch {
      toast.error('Failed to remove logo');
    }
  };

  const handleFaviconUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropper(file, 'favicon', async (croppedFile) => {
      try {
        const fd = new FormData();
        fd.append('file', croppedFile);
        await api.post('/university/favicon', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        await refreshUniversity();
        toast.success('Favicon updated');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Favicon upload failed');
      }
    });
  };

  const saveSetting = async (e) => {
    e.preventDefault();
    if (!newKey) return;
    try {
      await api.put('/admin/settings', { key: newKey, value: newVal, description: newDesc });
      toast.success('Setting saved');
      setNewKey('');
      setNewVal('');
      setNewDesc('');
      load();
    } catch {
      toast.error('Failed to save setting');
    }
  };

  const logColumns = [
    { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs font-semibold text-indigo-700">{r.action}</span> },
    { key: 'resource', label: 'Resource', render: (r) => <StatusBadge status={r.resource} /> },
    { key: 'user', label: 'Actor', render: (r) => (r.user ? `${r.user.firstName} ${r.user.lastName}` : 'System') },
    { key: 'details', label: 'Details' },
    { key: 'createdAt', label: 'Timestamp', render: (r) => new Date(r.createdAt).toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="University Branding & System Settings"
        subtitle="Configure university identity, official logo, brand colors, platform settings, and audit logs."
      />

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('university')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 flex items-center gap-2 ${
            tab === 'university' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Building2 className="w-4 h-4" /> University & Branding
        </button>
        <button
          onClick={() => setTab('system')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 flex items-center gap-2 ${
            tab === 'system' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <SettingsIcon className="w-4 h-4" /> Platform Config & Audit Trail
        </button>
      </div>

      {tab === 'university' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-600" /> University Logo
              </h3>
              <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-3">
                {university.logo ? (
                  <img
                    src={getAssetUrl(university.logo)}
                    alt="University Logo"
                    className="h-24 w-auto object-contain"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl">
                    {university.shortName || 'URTMS'}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 justify-center">
                  <label className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> {university.logo ? 'Update Logo' : 'Upload Logo'}
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {university.logo && (
                    <button
                      type="button"
                      onClick={handleLogoRemove}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium rounded-lg inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Browser Favicon</h3>
              <div className="flex items-center gap-3">
                {university.favicon && (
                  <img src={getAssetUrl(university.favicon)} alt="Favicon" className="w-8 h-8 rounded object-contain border border-slate-200 p-0.5" />
                )}
                <label className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Upload Favicon (.png, .ico, .svg)
                  <input type="file" accept=".png,.ico,.svg,.jpg" className="hidden" onChange={handleFaviconUpload} />
                </label>
              </div>
            </div>
          </div>

          <form onSubmit={uniForm.handleSubmit(saveUniversityInfo)} className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">General University Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">University Name *</label>
                <input {...uniForm.register('universityName', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Short Name / Acronym</label>
                <input {...uniForm.register('shortName')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">University Motto</label>
                <input {...uniForm.register('motto')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">University Description</label>
                <textarea {...uniForm.register('description')} rows={2} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Official Email</label>
                <input type="email" {...uniForm.register('email')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input {...uniForm.register('phone')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
                <input {...uniForm.register('website')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Physical Address</label>
                <input {...uniForm.register('address')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                <input {...uniForm.register('city')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
                <input {...uniForm.register('country')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Brand Colors</h4>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Primary Color</label>
                  <input type="color" {...uniForm.register('primaryColor')} className="w-full h-9 rounded border border-slate-300 cursor-pointer" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Secondary Color</label>
                  <input type="color" {...uniForm.register('secondaryColor')} className="w-full h-9 rounded border border-slate-300 cursor-pointer" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Accent Color</label>
                  <input type="color" {...uniForm.register('accentColor')} className="w-full h-9 rounded border border-slate-300 cursor-pointer" />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
                <Save className="w-4 h-4" /> Save University Settings
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Platform Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
              {settings.map((s) => (
                <div key={s._id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                  <p className="text-xs font-mono font-semibold text-indigo-700">{s.key}</p>
                  <p className="text-sm font-bold text-slate-900 mt-1">{String(s.value)}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{s.description}</p>
                </div>
              ))}
            </div>

            <form onSubmit={saveSetting} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
              <input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="Setting key..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={newVal} onChange={(e) => setNewVal(e.target.value)} placeholder="Value..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Save Setting
              </button>
            </form>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent System Activity Logs</h3>
            <DataTable columns={logColumns} data={logs} loading={loading} />
          </div>
        </div>
      )}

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
