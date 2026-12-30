import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import api from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    toast.success('All notifications marked as read');
    load();
  };

  const remove = async (id) => {
    await api.delete(`/notifications/${id}`);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Notifications Center"
        subtitle="Stay updated on proposal reviews, supervisor assignments, deadlines, and defense schedules."
        actions={
          <button onClick={markAllRead} className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg flex items-center gap-2">
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-2 stroke-1" />
            <p className="text-sm font-medium text-slate-700">No notifications</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n._id} className={`p-4 flex items-start justify-between gap-4 ${!n.isRead ? 'bg-indigo-50/40' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={n.type} />
                  <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.isRead && (
                  <button onClick={() => markRead(n._id)} className="text-xs font-medium text-indigo-600 hover:underline">
                    Mark read
                  </button>
                )}
                <button onClick={() => remove(n._id)} className="p-1.5 text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
