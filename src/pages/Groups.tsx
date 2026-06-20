import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { formatCurrency } from '@/utils/formatCurrency';
import { categoryStyle, avatarUrl } from '@/utils/groupHelpers';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';

export default function Groups() {
  const [groups, setGroups] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [g, inv] = await Promise.all([
        api.get('/groups'),
        api.get('/groups/invites/pending'),
      ]);
      setGroups(g.data);
      setInvites(inv.data);
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createGroup = async (data: Record<string, unknown>) => {
    const { data: group } = await api.post('/groups', data);
    toast.success('Group created — invite friends next');
    return group;
  };

  const acceptInvite = async (id: number) => {
    await api.post(`/groups/invites/${id}/accept`);
    toast.success('Joined group');
    load();
  };

  const rejectInvite = async (id: number) => {
    await api.post(`/groups/invites/${id}/reject`);
    toast.success('Invite declined');
    load();
  };

  const getIcon = (name: string) =>
    (Icons as Record<string, React.ComponentType<{ className?: string }>>)[name] || Icons.Users;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-bold text-on-surface">Your Groups</h1>
          <p className="text-secondary mt-1">Create circles, invite friends, and track budgets together.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-primary text-white px-8 py-3 rounded-full font-bold shadow-lg"
        >
          <Icons.PlusCircle className="w-5 h-5" />
          Create Group
        </button>
      </div>

      {invites.length > 0 && (
        <section className="bg-secondary-container/30 rounded-3xl p-6 border border-primary/20">
          <h2 className="text-lg font-bold text-primary mb-4">Pending invitations ({invites.length})</h2>
          <div className="space-y-3">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-surface-container-lowest rounded-2xl"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={avatarUrl(inv.inviter_name, inv.inviter_image)}
                    alt=""
                    className="w-12 h-12 rounded-full"
                  />
                  <div>
                    <p className="font-bold">{inv.inviter_name} invited you</p>
                    <p className="text-sm text-primary">{inv.group_name}</p>
                    <p className="text-xs text-secondary">{inv.category}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => acceptInvite(inv.id)}
                    className="px-4 py-2 rounded-full bg-primary text-white text-sm font-bold"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectInvite(inv.id)}
                    className="px-4 py-2 rounded-full border text-sm font-bold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Icons.Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((g) => {
            const style = categoryStyle[g.category] || categoryStyle.Friends;
            const Icon = getIcon(style.icon);
            const pct = g.total_budget > 0 ? Math.min(100, (g.total_spent / g.total_budget) * 100) : 0;
            return (
              <Link key={g.id} to={`/groups/${g.id}`} className="block">
                <article className="bg-surface-container-lowest rounded-3xl p-6 shadow-md border-t-4 border-primary h-full flex flex-col hover:-translate-y-1 transition-transform">
                  {g.group_image && (
                    <img src={g.group_image} alt="" className="w-full h-28 object-cover rounded-xl mb-4" />
                  )}
                  <div className="flex justify-between items-start mb-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${style.bg}`}>
                      <Icon className={`w-5 h-5 ${style.color}`} />
                    </div>
                    <span className="text-[10px] font-bold uppercase bg-surface-container-high px-2 py-1 rounded-lg">
                      {g.category}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold">{g.name}</h3>
                  <p className="text-xs text-secondary line-clamp-2 mb-3">{g.description}</p>
                  <p className="text-xs text-secondary mb-2">
                    {g.member_count} members · {g.my_role}
                  </p>
                  {g.total_budget > 0 && (
                    <div className="mt-auto">
                      <div className="flex justify-between text-[10px] font-bold uppercase mb-1">
                        <span>Budget</span>
                        <span className={g.budget_exceeded ? 'text-error' : ''}>{pct.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${g.budget_exceeded ? 'bg-error' : 'bg-primary'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs mt-2 text-secondary">
                        {formatCurrency(g.total_spent)} / {formatCurrency(g.total_budget)}
                      </p>
                    </div>
                  )}
                </article>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="border-2 border-dashed rounded-3xl min-h-[240px] flex flex-col items-center justify-center text-secondary hover:border-primary hover:text-primary"
          >
            <Icons.PlusCircle className="w-10 h-10 mb-2" />
            New group
          </button>
        </div>
      )}

      <CreateGroupModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={load}
        onSubmit={createGroup}
      />
    </div>
  );
}
