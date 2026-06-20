import React, { useEffect, useState, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '@/lib/axios';

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  group_id?: number;
  invite_id?: number;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<Notification[]>([]);

  const load = useCallback(async () => {
    try {
      const [c, n] = await Promise.all([
        api.get('/notifications/unread-count'),
        api.get('/notifications'),
      ]);
      setCount(c.data.count);
      setItems(n.data);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const handleClick = async (n: Notification) => {
    await api.put(`/notifications/${n.id}/read`);
    if (n.type === 'group_invite' && n.invite_id) {
      navigate('/groups');
    } else if (n.group_id) {
      navigate(`/groups/${n.group_id}`);
    }
    setOpen(false);
    load();
  };

  const markAll = async () => {
    await api.put('/notifications/read-all');
    toast.success('All caught up');
    load();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative text-secondary hover:text-primary transition-colors p-1"
      >
        <Bell className="w-5 h-5" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-error text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-10 w-80 max-h-96 overflow-y-auto bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/20 z-50">
            <div className="p-4 border-b border-outline-variant/20 flex justify-between items-center">
              <p className="font-bold text-sm">Notifications</p>
              {count > 0 && (
                <button type="button" onClick={markAll} className="text-xs text-primary font-bold">
                  Mark all read
                </button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="p-4 text-sm text-secondary">No notifications</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleClick(n)}
                  className={`w-full text-left p-4 border-b border-outline-variant/10 hover:bg-surface-container-low ${!n.is_read ? 'bg-primary/5' : ''}`}
                >
                  <p className="text-sm font-bold text-on-surface">{n.title}</p>
                  <p className="text-xs text-secondary mt-1">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
