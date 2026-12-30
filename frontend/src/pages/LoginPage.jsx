import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { GraduationCap, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUniversity } from '../context/UniversityContext';

const DEMO_ACCOUNTS = [
  { role: 'System Admin', email: 'admin@university.edu' },
  { role: 'Coordinator', email: 'coordinator@university.edu' },
  { role: 'Supervisor', email: 'supervisor@university.edu' },
  { role: 'Student', email: 'student@university.edu' },
  { role: 'Examiner', email: 'examiner@university.edu' },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const { university, getAssetUrl } = useUniversity();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const loggedIn = await login(values.email, values.password);
      toast.success(`Welcome back, ${loggedIn.firstName}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'Password@123');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col lg:flex-row">
      {/* Left Institutional Panel */}
      <div
        className="lg:w-1/2 p-8 lg:p-16 flex flex-col justify-between text-white"
        style={{
          background: `linear-gradient(135deg, ${university.secondaryColor || '#0f172a'} 0%, ${university.primaryColor || '#312e81'} 100%)`,
        }}
      >
        <div className="flex items-center gap-3.5">
          {university.logo ? (
            <img
              src={getAssetUrl(university.logo)}
              alt={university.universityName}
              className="w-12 h-12 rounded-xl object-contain bg-white/95 p-1.5 shadow-lg"
            />
          ) : (
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{ backgroundColor: university.primaryColor || '#4f46e5' }}
            >
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
          )}
          <div>
            <h1 className="text-lg font-bold tracking-wide">{university.universityName}</h1>
            <p className="text-xs text-indigo-200">{university.shortName || 'URTMS'} Academic Portal</p>
          </div>
        </div>

        <div className="my-12 max-w-lg">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-indigo-100 text-xs font-medium mb-6">
            <ShieldCheck className="w-3.5 h-3.5" /> {university.motto || 'Enterprise Academic Platform'}
          </span>
          <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
            University Research and Thesis Management System
          </h2>
          <p className="mt-4 text-slate-200 text-sm leading-relaxed">
            {university.description ||
              'Manage research proposals, peer reviews, supervisor assignments, progress milestones, thesis chapter submissions, examiner evaluations, and defense schedules in one unified academic portal.'}
          </p>
        </div>

        <p className="text-xs text-slate-300">
          &copy; {new Date().getFullYear()} {university.universityName}. All rights reserved.
        </p>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:w-1/2 bg-slate-50 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-8">
          <h3 className="text-2xl font-bold text-slate-900">Sign in to your account</h3>
          <p className="text-sm text-slate-500 mt-1">
            Enter your university credentials to access your role dashboard.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                University Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...register('email', { required: 'Email is required' })}
                  placeholder="name@university.edu"
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  {...register('password', { required: 'Password is required' })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Role Fill for Evaluation/Testing */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Demo Role Sign-In (Password@123)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 rounded-md border border-slate-200 transition"
                >
                  {acc.role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
