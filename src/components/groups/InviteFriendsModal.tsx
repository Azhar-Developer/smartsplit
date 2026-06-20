import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';
import api from '@/lib/axios';
import { avatarUrl } from '@/utils/groupHelpers';

interface Friend {
  id: number;
  full_name: string;
  unique_friend_id: string;
  profile_image?: string;
}

interface Props {
  open: boolean;
  groupId: number;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteFriendsModal({ open, groupId, onClose, onInvited }: Props) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get('/friends').then(({ data }) => setFriends(data)).finally(() => setLoading(false));
    setSelected([]);
  }, [open]);

  const toggle = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const sendInvites = async () => {
    if (!selected.length) return;
    setSending(true);
    try {
      await api.post(`/groups/${groupId}/invite`, { friend_ids: selected });
      onInvited();
      onClose();
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  const panel = (
    <div
      onClick={(e) => e.stopPropagation()}
      className="bg-surface-container-lowest rounded-3xl p-6 w-full max-w-md shadow-2xl max-h-[80vh] flex flex-col"
    >
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Invite friends</h3>
        <button type="button" onClick={onClose}>
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 min-h-[200px]">
        {loading && (
          <div className="flex justify-center py-10">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}
        {!loading && friends.length === 0 && (
          <p className="text-sm text-secondary text-center py-8">Add friends from the Friends page first.</p>
        )}
        {!loading &&
          friends.map((f) => (
            <label key={f.id} className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low cursor-pointer">
              <input type="checkbox" checked={selected.includes(f.id)} onChange={() => toggle(f.id)} />
              <img src={avatarUrl(f.full_name, f.profile_image)} alt="" className="w-10 h-10 rounded-full" />
              <span>
                <span className="block font-bold text-sm">{f.full_name}</span>
                <span className="block text-xs font-mono text-primary">{f.unique_friend_id}</span>
              </span>
            </label>
          ))}
      </div>
      <button
        type="button"
        disabled={!selected.length || sending}
        onClick={sendInvites}
        className="mt-4 w-full py-3 rounded-full bg-primary text-white font-bold disabled:opacity-50"
      >
        {sending ? 'Sending...' : `Send invite${selected.length === 1 ? '' : 's'}`}
      </button>
    </div>
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={onClose}
      >
        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}>
          {panel}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
