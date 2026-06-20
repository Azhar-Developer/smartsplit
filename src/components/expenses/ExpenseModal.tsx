import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Receipt, Users, Calendar, Banknote, Sparkles, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import toast from 'react-hot-toast';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExpenseModal({ isOpen, onClose }: ExpenseModalProps) {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  
  const [splitType, setSplitType] = useState<'equal' | 'exact' | 'percentage'>('equal');
  const [splitData, setSplitData] = useState<Record<number, string>>({});
  const [includedMembers, setIncludedMembers] = useState<Set<number>>(new Set());

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.get('/groups').then(res => setGroups(res.data)).catch(() => toast.error('Failed to load groups'));
    } else {
      setStep(1);
      setAmount('');
      setDescription('');
      setSelectedGroup(null);
      setSplitType('equal');
      setSplitData({});
      setIncludedMembers(new Set());
      setMembers([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedGroup) {
      api.get(`/groups/${selectedGroup}/members`)
         .then(res => {
           setMembers(res.data);
           setIncludedMembers(new Set(res.data.map((m: any) => m.id)));
         })
         .catch(() => toast.error('Failed to load members'));
    }
  }, [selectedGroup]);

  const validateSplits = () => {
    const totalInput = Number(amount) || 0;
    const includedSplitData = Object.entries(splitData)
      .filter(([id]) => includedMembers.has(Number(id)))
      .map(([, val]) => val);
      
    if (splitType === 'exact') {
      const sum = includedSplitData.reduce((a: number, b: string) => a + (Number(b) || 0), 0);
      return Math.abs(sum - totalInput) < 0.01;
    }
    if (splitType === 'percentage') {
      const sum = includedSplitData.reduce((a: number, b: string) => a + (Number(b) || 0), 0);
      return Math.abs(sum - 100) < 0.01;
    }
    return true;
  };

  const handleNext = () => {
    if (!amount || Number(amount) <= 0) return toast.error('Enter valid amount');
    if (!description) return toast.error('Enter description');
    if (!selectedGroup) return toast.error('Select a group');
    if (includedMembers.size === 0) return toast.error('Must include at least one member');
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) return handleNext();

    if (!validateSplits()) {
      return toast.error(splitType === 'exact' ? 'Exact amounts must equal total' : 'Percentages must equal 100%');
    }

    setIsSubmitting(true);
    try {
      const totalAmt = Number(amount);
      const builtSplits = members
        .filter(m => includedMembers.has(m.id))
        .map(m => {
          let amt = 0;
          let pct = null;

          if (splitType === 'equal') {
            amt = totalAmt / includedMembers.size;
          } else if (splitType === 'exact') {
            amt = Number(splitData[m.id]) || 0;
          } else if (splitType === 'percentage') {
            pct = Number(splitData[m.id]) || 0;
            amt = (totalAmt * pct) / 100;
          }

          return {
            user_id: m.id,
            split_amount: amt,
            split_percentage: pct
          };
        }).filter(s => s.split_amount > 0 || (s.split_percentage !== null && s.split_percentage > 0));

      if (builtSplits.length === 0) {
         toast.error('No members included in split amounts');
         setIsSubmitting(false);
         return;
      }

      await api.post('/expenses', {
        group_id: selectedGroup,
        description,
        amount: totalAmt,
        category: 'Miscellaneous',
        split_type: splitType,
        splits: builtSplits
      });

      toast.success('Expense added successfully');
      onClose();
      setTimeout(() => window.location.reload(), 1000);
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to add expense');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSplitDataChange = (userId: number, val: string) => {
    setSplitData(prev => ({ ...prev, [userId]: val }));
  };

  const toggleMember = (userId: number) => {
    setIncludedMembers(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
          />

          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[500px] bg-white rounded-[2.5rem] shadow-2xl z-[101] overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-10 pt-10 pb-6 flex justify-between items-center bg-surface-container-lowest shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-on-surface">Add New Expense</h2>
                <p className="text-sm text-secondary mt-1">Step {step} of 2: {step === 1 ? 'Expense Details' : 'Split Settings'}</p>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center hover:bg-surface-container-highest transition-colors"
                type="button"
              >
                <X className="w-5 h-5 text-on-surface" />
              </button>
            </div>

            <div className="p-10 overflow-y-auto">
              <form onSubmit={handleSubmit} className="space-y-8">
                {step === 1 ? (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-secondary uppercase tracking-widest pl-1">Amount</label>
                      <div className="relative group">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-4xl font-bold text-primary group-focus-within:scale-110 transition-transform">₹</span>
                        <input 
                          autoFocus
                          type="number"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-14 pr-8 py-6 bg-surface-container-low border-b-4 border-transparent focus:border-primary outline-none text-5xl font-bold text-on-surface transition-all placeholder:opacity-20"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-secondary uppercase tracking-widest pl-1">What was it for?</label>
                      <div className="relative">
                        <input 
                          type="text"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="e.g. Dinner"
                          className="w-full px-6 py-4 bg-surface-container-low border border-outline-variant/30 rounded-2xl focus:border-primary outline-none font-medium"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2">
                          <Receipt className="w-5 h-5 text-secondary" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-secondary uppercase tracking-widest pl-1">Select Group</label>
                      <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto no-scrollbar">
                        {groups.map(group => (
                          <button
                            key={group.id}
                            type="button"
                            onClick={() => setSelectedGroup(group.id)}
                            className={cn(
                              "px-4 py-3 rounded-xl border text-sm font-bold transition-all flex items-center gap-2",
                              selectedGroup === group.id 
                                ? "bg-primary text-white border-primary shadow-md" 
                                : "bg-white border-outline-variant/30 text-on-surface hover:bg-surface-container-low"
                            )}
                          >
                            <Users className="w-4 h-4 shrink-0" />
                            <span className="truncate">{group.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <div className="flex gap-2">
                      {['equal', 'exact', 'percentage'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setSplitType(type as any)}
                          className={cn(
                            "flex-1 py-2 text-sm font-bold uppercase tracking-wider rounded-xl transition-colors border",
                            splitType === type 
                              ? "bg-primary text-white border-primary" 
                              : "bg-surface-container border-outline-variant text-secondary hover:bg-surface-container-high"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>

                    <div className="bg-surface-container-low rounded-2xl p-4 border border-outline-variant/20 space-y-3">
                      {members.map(m => {
                        const isIncluded = includedMembers.has(m.id);
                        return (
                          <div key={m.id} className={cn("flex items-center justify-between transition-opacity", !isIncluded && "opacity-40")}>
                            <div className="flex items-center gap-3">
                              <button 
                                type="button" 
                                onClick={() => toggleMember(m.id)}
                                className={cn(
                                  "w-5 h-5 rounded border flex items-center justify-center transition-colors",
                                  isIncluded ? "bg-primary border-primary text-white" : "border-outline-variant bg-white"
                                )}
                              >
                                {isIncluded && <Check className="w-3 h-3 text-white" />}
                              </button>
                              <span className="font-medium text-sm">{m.full_name}</span>
                            </div>

                            {isIncluded && (
                              splitType === 'equal' ? (
                                <span className="text-primary font-bold">₹{(Number(amount) / includedMembers.size).toFixed(2)}</span>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    value={splitData[m.id] || ''}
                                    onChange={(e) => handleSplitDataChange(m.id, e.target.value)}
                                    placeholder={splitType === 'exact' ? '0.00' : '0'}
                                    className="w-24 text-right px-3 py-1 bg-white border border-outline-variant/30 font-bold rounded"
                                  />
                                  {splitType === 'percentage' && <span className="text-xs font-bold text-secondary">%</span>}
                                </div>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                <div className="flex gap-4 pt-4">
                  {step === 2 && (
                    <button 
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-8 py-4 bg-surface-container-high rounded-full font-bold text-on-surface hover:bg-surface-container-highest transition-all"
                    >
                      Back
                    </button>
                  )}
                  <button 
                    disabled={isSubmitting || !amount || !description || !selectedGroup}
                    type="submit"
                    className="flex-1 bg-primary text-white py-4 rounded-full font-bold shadow-xl shadow-primary/20 hover:opacity-90 active:scale-95 disabled:opacity-30 disabled:grayscale transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        {step === 1 ? 'Next Step' : 'Confirm Expense'}
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
