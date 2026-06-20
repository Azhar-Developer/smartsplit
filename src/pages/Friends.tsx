import React, { useState, useEffect, useCallback } from 'react';
import * as Icons from 'lucide-react';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { useAuth } from '../context/AuthContext';

interface FriendUser {
  id: number;
  full_name: string;
  email: string;
  unique_friend_id: string;
  profile_image?: string;
}

interface SearchResult {
  user: FriendUser;
  already_friends: boolean;
  request_pending: boolean;
}

interface FriendRow extends FriendUser {
  friendship_id: number;
  friends_since: string;
}

interface FriendRequest {
  id: number;
  created_at: string;
  user: FriendUser;
}

export default function Friends() {
  const { user, refreshUser, loading: authLoading } = useAuth();
  const [searchId, setSearchId] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);

  const loadFriendsData = useCallback(async () => {
    setLoading(true);
    try {
      const [friendsRes, requestsRes] = await Promise.all([
        api.get('/friends'),
        api.get('/friends/requests'),
      ]);
      setFriends(friendsRes.data);
      setIncoming(requestsRes.data.incoming || []);
      setOutgoing(requestsRes.data.outgoing || []);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to load friends');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser().catch(() => undefined);
    loadFriendsData();
  }, [loadFriendsData, refreshUser]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchId.trim().toUpperCase();
    if (!query) {
      toast.error('Enter a Friend ID');
      return;
    }

    setSearching(true);
    setSearchResult(null);
    try {
      const { data } = await api.get('/friends/search', { params: { q: query } });
      setSearchResult(data);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'User not found');
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (uniqueFriendId: string) => {
    setActionId(-1);
    try {
      await api.post('/friends/request', { unique_friend_id: uniqueFriendId });
      toast.success('Friend request sent');
      setSearchResult(null);
      setSearchId('');
      await loadFriendsData();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to send request');
    } finally {
      setActionId(null);
    }
  };

  const handleAccept = async (requestId: number) => {
    setActionId(requestId);
    try {
      await api.post(`/friends/request/${requestId}/accept`);
      toast.success('Friend request accepted');
      await loadFriendsData();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to accept request');
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (requestId: number) => {
    setActionId(requestId);
    try {
      await api.post(`/friends/request/${requestId}/reject`);
      toast.success('Friend request rejected');
      await loadFriendsData();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to reject request');
    } finally {
      setActionId(null);
    }
  };

  const handleRemoveFriend = async (friendId: number) => {
    if (!window.confirm('Remove this friend?')) return;
    setActionId(friendId);
    try {
      await api.delete(`/friends/${friendId}`);
      toast.success('Friend removed');
      await loadFriendsData();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to remove friend');
    } finally {
      setActionId(null);
    }
  };

  const copyFriendId = () => {
    if (!user?.unique_friend_id) return;
    navigator.clipboard.writeText(user.unique_friend_id);
    toast.success('Friend ID copied');
  };

  const avatarUrl = (u: FriendUser) =>
    u.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.full_name}`;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="glass-card rounded-2xl p-6 border-l-4 border-primary flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Your Unique Friend ID</p>
          <p className="text-3xl font-bold text-on-surface mt-1 tracking-wider font-mono">
            {authLoading ? '...' : user?.unique_friend_id || 'Loading...'}
          </p>
          <p className="text-xs text-secondary mt-1">Share this ID so others can add you</p>
        </div>
        <button
          type="button"
          onClick={copyFriendId}
          className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-full font-bold shadow-lg hover:shadow-xl transition-all active:scale-95"
        >
          <Icons.Copy className="w-4 h-4" />
          Copy ID
        </button>
      </div>

      <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
        <h2 className="text-xl font-bold text-on-surface mb-4">Add Friend by ID</h2>
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <motion.div className="relative flex-1">
            <Icons.Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value.toUpperCase())}
              placeholder="e.g. SSAI48291 or SPLITX7A2"
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low focus:border-primary focus:outline-none font-mono tracking-wider uppercase"
            />
          </motion.div>
          <button
            type="submit"
            disabled={searching}
            className="px-8 py-3 rounded-full bg-primary text-white font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {searching ? <Icons.Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
          </button>
        </form>

        {searchResult && (
          <div className="mt-6 p-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img src={avatarUrl(searchResult.user)} alt="" className="w-14 h-14 rounded-full border-2 border-white shadow-sm" />
              <div>
                <p className="font-bold text-on-surface">{searchResult.user.full_name}</p>
                <p className="text-xs font-mono text-primary">{searchResult.user.unique_friend_id}</p>
              </div>
            </div>
            {searchResult.already_friends ? (
              <span className="text-sm font-bold text-tertiary-container">Already friends</span>
            ) : searchResult.request_pending ? (
              <span className="text-sm font-bold text-secondary">Request pending</span>
            ) : (
              <button
                type="button"
                onClick={() => handleSendRequest(searchResult.user.unique_friend_id)}
                disabled={actionId === -1}
                className="px-6 py-2 rounded-full bg-primary text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {actionId === -1 ? <Icons.Loader2 className="w-4 h-4 animate-spin" /> : <Icons.UserPlus className="w-4 h-4" />}
                Send Request
              </button>
            )}
          </div>
        )}
      </section>

      <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
        <h2 className="text-xl font-bold text-on-surface mb-6">Pending Requests</h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <Icons.Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : incoming.length === 0 && outgoing.length === 0 ? (
          <p className="text-secondary text-sm">No pending requests.</p>
        ) : (
          <div className="space-y-6">
            {incoming.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-3">Incoming</p>
                <div className="space-y-3">
                  {incoming.map((req) => (
                    <motion.div
                      key={req.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-container-low"
                    >
                      <div className="flex items-center gap-3">
                        <img src={avatarUrl(req.user)} alt="" className="w-10 h-10 rounded-full" />
                        <div>
                          <p className="font-bold text-on-surface text-sm">{req.user.full_name}</p>
                          <p className="text-xs font-mono text-primary">{req.user.unique_friend_id}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAccept(req.id)}
                          disabled={actionId === req.id}
                          className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          {actionId === req.id ? <Icons.Loader2 className="w-3 h-3 animate-spin" /> : <Icons.Check className="w-3 h-3" />}
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(req.id)}
                          disabled={actionId === req.id}
                          className="px-4 py-2 rounded-full border border-outline-variant text-secondary text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <Icons.X className="w-3 h-3" />
                          Reject
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
            {outgoing.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-3">Sent</p>
                <div className="space-y-3">
                  {outgoing.map((req) => (
                    <div key={req.id} className="flex items-center gap-3 p-4 rounded-2xl bg-surface-container-low">
                      <img src={avatarUrl(req.user)} alt="" className="w-10 h-10 rounded-full" />
                      <div className="flex-1">
                        <p className="font-bold text-on-surface text-sm">{req.user.full_name}</p>
                        <p className="text-xs font-mono text-primary">{req.user.unique_friend_id}</p>
                      </div>
                      <span className="text-xs font-bold text-secondary uppercase">Pending</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="bg-surface-container-lowest rounded-3xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
        <h2 className="text-xl font-bold text-on-surface mb-6">Your Friends ({friends.length})</h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <Icons.Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : friends.length === 0 ? (
          <p className="text-secondary text-sm">No friends yet. Search by Friend ID to connect.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {friends.map((friend) => (
              <motion.div
                key={friend.friendship_id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-between p-4 rounded-2xl border border-outline-variant/20 bg-surface-container-low hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img src={avatarUrl(friend)} alt="" className="w-12 h-12 rounded-full shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-on-surface truncate">{friend.full_name}</p>
                    <p className="text-xs font-mono text-primary">{friend.unique_friend_id}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveFriend(friend.id)}
                  disabled={actionId === friend.id}
                  className="p-2 rounded-full text-error hover:bg-error/10 transition-colors disabled:opacity-50 shrink-0"
                  title="Remove friend"
                >
                  {actionId === friend.id ? (
                    <Icons.Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Icons.UserMinus className="w-5 h-5" />
                  )}
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
