import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Shield, User, Camera, Trash2, Settings, KeyRound } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import Avatar from '../components/ui/Avatar';
import StatusBadge from '../components/ui/StatusBadge';
import ImageCropper from '../components/ui/ImageCropper';
import { useImageCropper } from '../hooks/useImageCropper';

export default function ProfilePage() {
  const { user, profile, refreshUser } = useAuth();
  const { cropperState, openCropper, closeCropper } = useImageCropper();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [tab, setTab] = useState(initialTab);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && ['overview', 'settings', 'password'].includes(t)) {
      setTab(t);
    }
  }, [searchParams]);

  const changeTab = (t) => {
    setTab(t);
    setSearchParams({ tab: t });
  };

  const profileForm = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || '',
      gender: user?.gender || '',
      nationality: user?.nationality || '',
      qualifications: profile?.qualifications || '',
      specialization: profile?.specialization || '',
      academicPosition: profile?.academicPosition || '',
      experience: profile?.experience ?? 5,
      researchInterests: (profile?.researchInterests || []).join(', '),
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        gender: user.gender || '',
        nationality: user.nationality || '',
        qualifications: profile?.qualifications || '',
        specialization: profile?.specialization || '',
        academicPosition: profile?.academicPosition || '',
        experience: profile?.experience ?? 5,
        researchInterests: (profile?.researchInterests || []).join(', '),
      });
    }
  }, [user, profile, profileForm]);

  const pwForm = useForm();

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropper(file, 'avatar', async (croppedFile) => {
      try {
        const fd = new FormData();
        fd.append('file', croppedFile);
        await api.post('/auth/profile/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        await refreshUser();
        toast.success('Profile photograph updated');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Photo upload failed');
      }
    });
  };

  const handlePhotoRemove = async () => {
    try {
      await api.delete('/auth/profile/photo');
      await refreshUser();
      toast.success('Profile photograph removed');
    } catch {
      toast.error('Failed to remove photograph');
    }
  };

  const onProfileSubmit = async (values) => {
    setSaving(true);
    try {
      await api.put('/auth/profile', values);
      await refreshUser();
      toast.success('Profile settings updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const onPasswordSubmit = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    try {
      await api.put('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password changed successfully');
      pwForm.reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    }
  };

  const InfoRow = ({ label, value }) => (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex justify-between gap-4 text-xs">
      <span className="text-slate-500 font-medium">{label}</span>
      <span className="text-slate-900 font-semibold text-right">{value || '—'}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile & Account Settings" subtitle="Manage your personal details, profile photograph, and account security." />

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Avatar src={user?.profileImage} firstName={user?.firstName} lastName={user?.lastName} size="xl" />
            <label
              className="absolute bottom-0 right-0 p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow cursor-pointer"
              title="Upload / Change Photograph"
            >
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{user?.firstName} {user?.lastName}</h2>
              <StatusBadge status={user?.accountStatus || (user?.isActive ? 'Active' : 'Inactive')} />
            </div>
            <p className="text-xs text-slate-500 mt-1 capitalize">Role: <strong>{user?.role}</strong> &bull; {user?.email}</p>
            {user?.profileImage && (
              <button onClick={handlePhotoRemove} className="mt-2 inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline">
                <Trash2 className="w-3 h-3" /> Remove photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => changeTab('overview')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 flex items-center gap-2 ${
            tab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <User className="w-4 h-4" /> My Profile
        </button>
        <button
          onClick={() => changeTab('settings')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 flex items-center gap-2 ${
            tab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Settings className="w-4 h-4" /> Profile Settings
        </button>
        <button
          onClick={() => changeTab('password')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 flex items-center gap-2 ${
            tab === 'password' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <KeyRound className="w-4 h-4" /> Change Password
        </button>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Account & Personal Information</h3>
            <InfoRow label="Full Name" value={`${user?.firstName} ${user?.lastName}`} />
            <InfoRow label="Email" value={user?.email} />
            <InfoRow label="Phone" value={user?.phone} />
            <InfoRow label="Gender" value={user?.gender} />
            <InfoRow label="Nationality" value={user?.nationality} />
            <InfoRow label="Address" value={user?.address} />
            <InfoRow label="Role" value={user?.role?.toUpperCase()} />
            <InfoRow label="Account Status" value={user?.accountStatus || (user?.isActive ? 'Active' : 'Inactive')} />
          </div>

          {profile && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {user?.role === 'student' ? 'Academic & Research Record (Read-Only)' : 'Professional Record'}
              </h3>
              {user?.role === 'student' && (
                <>
                  <InfoRow label="Student ID" value={profile.studentId} />
                  <InfoRow label="Department" value={profile.department?.name} />
                  <InfoRow label="Program" value={profile.program} />
                  <InfoRow label="Academic Level" value={profile.academicLevel} />
                  <InfoRow label="Academic Year" value={profile.academicYear} />
                  <InfoRow label="Academic Status" value={profile.academicStatus} />
                  <InfoRow label="Research Status" value={profile.researchStatus} />
                  <InfoRow
                    label="Assigned Supervisor"
                    value={
                      profile.assignedSupervisor
                        ? `${profile.assignedSupervisor.title} ${profile.assignedSupervisor.user?.firstName} ${profile.assignedSupervisor.user?.lastName}`
                        : 'Unassigned'
                    }
                  />
                </>
              )}
              {user?.role === 'supervisor' && (
                <>
                  <InfoRow label="Employee / Staff ID" value={profile.staffId} />
                  <InfoRow label="Academic Position" value={profile.academicPosition} />
                  <InfoRow label="Qualifications" value={profile.qualifications} />
                  <InfoRow label="Specialization" value={profile.specialization} />
                  <InfoRow label="Experience" value={`${profile.experience ?? 5} years`} />
                  <InfoRow label="Employment Status" value={profile.employmentStatus} />
                </>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-2xl">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Edit Permitted Profile Fields</h3>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
              <input {...profileForm.register('firstName', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
              <input {...profileForm.register('lastName', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                {...profileForm.register('email')}
                disabled={user?.role === 'student'}
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  user?.role === 'student' ? 'bg-slate-100 border-slate-200 text-slate-500' : 'border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input {...profileForm.register('phone')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select {...profileForm.register('gender')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="">Select...</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nationality</label>
              <input {...profileForm.register('nationality')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input {...profileForm.register('address')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>

            {user?.role === 'supervisor' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Academic Position</label>
                  <input {...profileForm.register('academicPosition')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Years of Experience</label>
                  <input type="number" {...profileForm.register('experience')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Qualifications</label>
                  <input {...profileForm.register('qualifications')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
                  <input {...profileForm.register('specialization')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Research Interests (comma-separated)</label>
                  <input {...profileForm.register('researchInterests')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
              </>
            )}

            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={saving} className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'password' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-md">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" /> Change Password
          </h3>
          <form onSubmit={pwForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
              <input type="password" {...pwForm.register('currentPassword', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">New Password (min 6 chars)</label>
              <input type="password" {...pwForm.register('newPassword', { required: true, minLength: 6 })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
              <input type="password" {...pwForm.register('confirmPassword', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-900">
              Update Password
            </button>
          </form>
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
