import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';
import { GROUP_CATEGORIES } from '@/utils/groupHelpers';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
}

const inputClass =
  'mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low focus:border-primary focus:outline-none';

export function CreateGroupModal({ open, onClose, onCreated, onSubmit }: Props) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Trip',
    group_image: '',
    currency: 'INR',
    trip_budget: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({
        ...form,
        trip_budget: Number(form.trip_budget) || 0,
        group_image: form.group_image || undefined,
      });
      setForm({ name: '', description: '', category: 'Trip', group_image: '', currency: 'INR', trip_budget: '' });
      onCreated();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-3xl p-8 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-on-surface">Create Group</h2>
              <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-surface-container">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Group name">
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Category">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>
                  {GROUP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Description">
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className={`${inputClass} resize-none`} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Budget">
                  <input type="number" min={0} value={form.trip_budget} onChange={(e) => setForm({ ...form, trip_budget: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Currency">
                  <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={inputClass} />
                </Field>
              </div>
              <Field label="Cover image URL">
                <input value={form.group_image} onChange={(e) => setForm({ ...form, group_image: e.target.value })} className={inputClass} />
              </Field>
              <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-primary text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create group'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-bold text-secondary uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}
