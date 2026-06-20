import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '../utils/formatCurrency';

export default function History() {
  const [expenses, setExpenses] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/history').then(r => r.json()).then(setExpenses).catch(console.error);
  }, []);

  const getIcon = (name: string) => (Icons as any)[name] || Icons.FileText;

  return (
    <div className="space-y-6">
      {/* AI Summary Insight */}
      <motion.section 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="ai-border glass-card p-6 flex items-center gap-6 shadow-sm border-l-4 border-primary"
      >
        <div className="bg-primary/10 p-3 rounded-full flex items-center justify-center">
          <Icons.Sparkles className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-primary">AI Spending Insight</h3>
          <p className="text-sm text-on-surface-variant mt-1">
            Your "Dining Out" expenses are 15% higher than the group average this month. Consider checking the "Weekly Brunch" splits.
          </p>
        </div>
        <button className="text-primary font-bold text-sm hover:underline whitespace-nowrap">View Analytics</button>
      </motion.section>

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/10 flex flex-wrap items-center gap-4">
        <div className="flex-1 flex gap-4 min-w-[600px]">
          <div className="relative flex-1 group">
            <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-[10px] font-bold text-secondary uppercase tracking-widest z-10 transition-colors group-focus-within:text-primary">Date Range</label>
            <div className="relative">
              <select className="w-full bg-background border border-outline-variant rounded-xl px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none appearance-none cursor-pointer">
                <option>Last 30 Days</option>
                <option>Last 3 Months</option>
                <option>Custom Range</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-secondary">
                <Icons.Filter className="w-4 h-4" />
              </div>
            </div>
          </div>
          <div className="relative flex-1 group">
            <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-[10px] font-bold text-secondary uppercase tracking-widest z-10 group-focus-within:text-primary">Category</label>
            <select className="w-full bg-background border border-outline-variant rounded-xl px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none appearance-none cursor-pointer">
              <option>All Categories</option>
              <option>Food & Drink</option>
              <option>Rent & Bills</option>
              <option>Travel</option>
            </select>
          </div>
          <div className="relative flex-1 group">
            <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-[10px] font-bold text-secondary uppercase tracking-widest z-10 group-focus-within:text-primary">Group</label>
            <select className="w-full bg-background border border-outline-variant rounded-xl px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none appearance-none cursor-pointer">
              <option>All Groups</option>
              <option>Roommates</option>
              <option>Euro Trip '24</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-6 py-2.5 bg-surface-container-high hover:bg-surface-container-highest text-secondary text-sm font-bold rounded-xl transition-all">
            <Icons.FileDown className="w-4 h-4" />
            Export
          </button>
          <button className="px-6 py-2.5 bg-primary text-white text-sm font-bold rounded-xl shadow-md active:scale-95 transition-transform">
            Apply Filters
          </button>
        </div>
      </div>

      {/* Expense History Table */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-sm border border-outline-variant/10 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-outline-variant/30">
            <tr>
              <th className="px-8 py-5 text-[10px] font-bold text-secondary uppercase tracking-widest">Date</th>
              <th className="px-8 py-5 text-[10px] font-bold text-secondary uppercase tracking-widest">Description</th>
              <th className="px-8 py-5 text-[10px] font-bold text-secondary uppercase tracking-widest">Group</th>
              <th className="px-8 py-5 text-[10px] font-bold text-secondary uppercase tracking-widest">Category</th>
              <th className="px-8 py-5 text-[10px] font-bold text-secondary uppercase tracking-widest text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {expenses.length === 0 && (
              <tr>
                <td colSpan={5} className="px-8 py-6 text-center text-sm text-secondary">No expenses found.</td>
              </tr>
            )}
            {expenses.map((expense) => {
              const Icon = getIcon(expense.icon_name || 'Receipt');
              return (
              <motion.tr 
                key={expense.id}
                whileHover={{ backgroundColor: 'rgba(234, 239, 238, 0.4)' }}
                className="transition-colors group cursor-pointer"
              >
                <td className="px-8 py-6 text-sm text-on-surface font-medium">{expense.date}</td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-on-surface">{expense.name}</span>
                    {expense.badge && (
                      <span className={cn("text-[8px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1", expense.badge_color)}>
                        <Icons.Sparkles className="w-2.5 h-2.5" />
                        {expense.badge}
                      </span>
                    )}
                  </div>
                  {expense.note && <p className="text-[10px] text-secondary mt-1">{expense.note}</p>}
                </td>
                <td className="px-8 py-6">
                  <span className="bg-secondary-container/50 text-on-secondary-container px-3 py-1 rounded-lg text-[10px] font-bold tracking-tight">
                    {expense.group_name || 'Personal'}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2 text-secondary">
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-medium">{expense.category}</span>
                  </div>
                </td>
                <td className="px-8 py-6 text-right">
                  <span className="text-lg font-bold text-on-surface">{formatCurrency(expense.amount)}</span>
                </td>
              </motion.tr>
            )})}
          </tbody>
        </table>
        
        {/* Pagination */}
        <div className="bg-surface-container-low/50 px-8 py-4 flex justify-between items-center border-t border-outline-variant/30">
          <p className="text-xs text-secondary font-medium">Showing 1-{Math.min(expenses.length, 10)} of {expenses.length} expenses</p>
          <div className="flex gap-2">
            <button className="p-2 bg-surface-container-high rounded-full hover:bg-surface-container-highest transition-colors">
              <Icons.ArrowLeft className="w-4 h-4 text-secondary" />
            </button>
            <button className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow-sm">1</button>
            <button className="p-2 bg-surface-container-high rounded-full hover:bg-surface-container-highest transition-colors">
              <Icons.ArrowRight className="w-4 h-4 text-secondary" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
