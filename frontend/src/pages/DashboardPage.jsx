import { useEffect, useState } from 'react';
import {
  GraduationCap,
  UserCheck,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  FolderKanban,
  BookCheck,
  CalendarClock,
  Bell,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/ui/StatCard';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#f43f5e', '#6366f1', '#64748b'];

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/dashboard/summary');
        setData(res.data.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const m = data?.metrics || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.firstName}`}
        subtitle="Real-time research governance, thesis milestones, and institutional overview."
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {hasRole('admin', 'coordinator', 'supervisor') && (
          <StatCard
            title={user?.role === 'supervisor' ? 'Assigned Students' : 'Total Students'}
            value={m.totalStudents}
            icon={GraduationCap}
            accent="indigo"
          />
        )}
        {hasRole('admin', 'coordinator') && (
          <StatCard title="Supervisors" value={m.totalSupervisors} icon={UserCheck} accent="blue" />
        )}
        <StatCard title="Total Proposals" value={m.totalProposals} icon={FileText} accent="indigo" />
        <StatCard title="Pending Proposals" value={m.pendingProposals} icon={Clock} accent="amber" />
        <StatCard title="Approved Proposals" value={m.approvedProposals} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Rejected Proposals" value={m.rejectedProposals} icon={XCircle} accent="rose" />
        <StatCard title="Active Projects" value={m.activeProjects} icon={FolderKanban} accent="blue" />
        <StatCard title="Completed Theses" value={m.completedTheses} icon={BookCheck} accent="emerald" />
        <StatCard title="Pending Thesis Reviews" value={m.pendingThesisReviews} icon={FileText} accent="purple" />
        <StatCard title="Upcoming Defenses" value={m.upcomingDefensesCount} icon={CalendarClock} accent="indigo" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Proposals by Status</h3>
          {charts.proposalChart?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.proposalChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {charts.proposalChart.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-16 text-center">No proposal data available yet.</p>
          )}
        </div>

        {hasRole('admin', 'coordinator') ? (
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Research Activity by Department</h3>
            {charts.departmentChart?.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.departmentChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="proposals" name="Proposals" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="projects" name="Projects" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-16 text-center">No department statistics yet.</p>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-600" /> Important Notifications
              </h3>
              <span className="text-xs text-slate-500">{m.unreadNotifications} unread</span>
            </div>
            <div className="space-y-3">
              {(data?.recentNotifications || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-12 text-center">You have no notifications.</p>
              ) : (
                data.recentNotifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-3 rounded-lg border ${
                      n.isRead ? 'border-slate-100 bg-slate-50/50' : 'border-indigo-100 bg-indigo-50/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Upcoming Defenses & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-indigo-600" /> Upcoming Defense Schedules
          </h3>
          {(data?.upcomingDefenses || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No upcoming defenses scheduled.</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingDefenses.map((def) => (
                <div key={def._id} className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {def.project?.title || 'Thesis Defense'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {def.student?.user?.firstName} {def.student?.user?.lastName} &bull; {def.venue} ({def.mode})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-indigo-600">
                      {new Date(def.defenseDate).toLocaleDateString()}
                    </p>
                    <p className="text-[11px] text-slate-500">{def.startTime}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" /> Recent Activities
          </h3>
          {(data?.recentActivities || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No recent activity logged.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentActivities.map((act) => (
                <div key={act._id} className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900">{act.details || act.action}</p>
                    <p className="text-[11px] text-slate-500">
                      {act.user ? `${act.user.firstName} ${act.user.lastName} (${act.user.role})` : 'System'}
                    </p>
                  </div>
                  <StatusBadge status={act.resource} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
