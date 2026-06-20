import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Icons from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { formatCurrency } from '@/utils/formatCurrency';
import { avatarUrl, categoryStyle } from '@/utils/groupHelpers';
import { InviteFriendsModal } from '@/components/groups/InviteFriendsModal';
import { useAuth } from '@/context/AuthContext';

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const groupId = Number(id);

  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [budgetEdit, setBudgetEdit] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/groups/${groupId}`);
      setGroup(data);
      setBudgetEdit(String(data.total_budget || ''));
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Cannot load group');
      navigate('/groups');
    } finally {
      setLoading(false);
    }
  }, [groupId, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const saveBudget = async () => {
    setSavingBudget(true);
    try {
      await api.put(`/groups/${groupId}/budget`, { total_budget: Number(budgetEdit) || 0 });
      toast.success('Budget updated');
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to update budget');
    } finally {
      setSavingBudget(false);
    }
  };

  const removeMember = async (userId: number) => {
    if (!window.confirm('Remove this member from the group?')) return;
    try {
      await api.delete(`/groups/${groupId}/members/${userId}`);
      toast.success('Member removed');
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to remove member');
    }
  };

  const deleteGroup = async () => {
    if (!window.confirm('Delete this group permanently?')) return;
    try {
      await api.delete(`/groups/${groupId}`);
      toast.success('Group deleted');
      navigate('/groups');
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to delete group');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Icons.Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  if (!group) return null;

  const style = categoryStyle[group.category] || categoryStyle.Friends;
  const Icon = (Icons as Record<string, React.ComponentType<{ className?: string }>>)[style.icon] || Icons.Users;
  const isAdmin = group.my_role === 'admin';
  const pct = group.budget_percent || 0;
  const remaining = group.remaining_budget ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/groups" className="text-sm text-primary font-bold mb-2 inline-block">
            ← Back to groups
          </Link>
          <div className="flex items-center gap-3 mt-2">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${style.bg}`}>
              <Icon className={`w-6 h-6 ${style.color}`} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{group.name}</h1>
              <p className="text-secondary text-sm">{group.category} · {group.member_count} members</p>
            </div>
          </div>
          {group.description && <p className="text-secondary mt-3 max-w-2xl">{group.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setShowInvite(true)}
                className="px-5 py-2.5 rounded-full bg-primary text-white font-bold text-sm"
              >
                Invite friends
              </button>
              <button
                type="button"
                onClick={deleteGroup}
                className="px-5 py-2.5 rounded-full border border-error text-error font-bold text-sm"
              >
                Delete group
              </button>
            </>
          )}
        </div>
      </div>

      {group.group_image && (
        <img src={group.group_image} alt="" className="w-full max-h-56 object-cover rounded-3xl" />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Your balance" value={formatCurrency(group.my_balance)} hint={group.my_balance >= 0 ? 'you are owed' : 'you owe'} />
        <StatCard label="Total spent" value={formatCurrency(group.total_spent)} />
        <StatCard label="Pending settlements" value={String(group.pending_settlements)} />
        <StatCard label="Your role" value={group.my_role} />
      </div>

      <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-md border border-outline-variant/10">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
          <h2 className="text-lg font-bold">Trip budget</h2>
          {group.budget_exceeded && (
            <span className="text-xs font-bold text-error bg-error-container/30 px-3 py-1 rounded-full">
              Budget exceeded
            </span>
          )}
        </div>
        <div className="h-3 bg-surface-container-high rounded-full overflow-hidden mb-4">
          <div
            className={`h-full rounded-full transition-all ${group.budget_exceeded ? 'bg-error' : 'bg-primary'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-secondary uppercase font-bold">Budget</p>
            <p className="text-lg font-bold">{formatCurrency(Number(group.total_budget) || 0)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary uppercase font-bold">Spent</p>
            <p className="text-lg font-bold">{formatCurrency(group.total_spent)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary uppercase font-bold">Remaining</p>
            <p className={`text-lg font-bold ${remaining < 0 ? 'text-error' : ''}`}>{formatCurrency(remaining)}</p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-2 mt-4 max-w-md">
            <input
              type="number"
              min={0}
              value={budgetEdit}
              onChange={(e) => setBudgetEdit(e.target.value)}
              className="flex-1 px-4 py-2 rounded-xl border border-outline-variant"
            />
            <button
              type="button"
              disabled={savingBudget}
              onClick={saveBudget}
              className="px-4 py-2 rounded-full bg-primary text-white font-bold text-sm"
            >
              {savingBudget ? 'Saving...' : 'Update'}
            </button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-md">
          <h2 className="text-lg font-bold mb-4">Members</h2>
          <ul className="space-y-3">
            {group.members?.map((m: any) => (
              <li key={m.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src={avatarUrl(m.full_name, m.profile_image)} alt="" className="w-10 h-10 rounded-full" />
                  <div>
                    <p className="font-bold text-sm">
                      {m.full_name}
                      {m.id === user?.id && ' (you)'}
                    </p>
                    <p className="text-xs text-secondary capitalize">{m.role}</p>
                  </div>
                </div>
                {isAdmin && m.role !== 'admin' && m.id !== user?.id && (
                  <button
                    type="button"
                    onClick={() => removeMember(m.id)}
                    className="text-xs text-error font-bold"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-md">
          <h2 className="text-lg font-bold mb-4">Recent activity</h2>
          {group.recent_expenses?.length === 0 ? (
            <p className="text-sm text-secondary">No expenses yet. Add one from the sidebar.</p>
          ) : (
            <ul className="space-y-3">
              {group.recent_expenses?.map((e: any) => (
                <li key={e.id} className="flex justify-between items-start border-b border-outline-variant/10 pb-3">
                  <div>
                    <p className="font-bold text-sm">{e.description}</p>
                    <p className="text-xs text-secondary">
                      {e.paid_by_name} · {new Date(e.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-bold text-primary">{formatCurrency(Number(e.amount))}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <InviteFriendsModal
        open={showInvite}
        groupId={groupId}
        onClose={() => setShowInvite(false)}
        onInvited={() => {
          toast.success('Invitations sent');
          load();
        }}
      />
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/10">
      <p className="text-xs font-bold text-secondary uppercase">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {hint && <p className="text-xs text-secondary mt-1">{hint}</p>}
    </div>
  );
}
