import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { TrendingDown, Sparkles, PiggyBank, ArrowRight, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '../utils/formatCurrency';

const trendData = [
  { name: 'WK 1', value: 150 },
  { name: 'WK 2', value: 300 },
  { name: 'WK 3', value: 200 },
  { name: 'WK 4', value: 450 },
  { name: 'WK 5', value: 380 },
];

const categoryData = [
  { name: 'Living', value: 70, color: '#006767' },
  { name: 'Food & Drink', value: 25, color: '#228633' },
  { name: 'Other', value: 5, color: '#bcc9c8' },
];

export default function Analytics() {
  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold text-on-surface">Spending Intelligence</h1>
          <p className="text-secondary mt-1">Real-time breakdown of your shared and personal expenses.</p>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-2 rounded-full bg-surface-container-high text-on-surface font-bold text-sm hover:bg-surface-container-highest transition-colors">This Month</button>
          <button className="px-6 py-2 rounded-full bg-primary text-white font-bold text-sm hover:opacity-90 transition-opacity shadow-md">Export CSV</button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Trend Analysis Card */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-xl font-bold text-on-surface">Spending Trend</h3>
            <div className="flex items-center gap-2 text-tertiary">
              <TrendingDown className="w-5 h-5" />
              <span className="text-sm font-bold uppercase tracking-widest">12% lower than last month</span>
            </div>
          </div>
          
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006767" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#006767" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 25px rgba(0,0,0,0.05)' 
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#006767" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between mt-4 px-4 text-secondary text-[10px] font-bold uppercase tracking-widest">
            {trendData.map(d => <span key={d.name}>{d.name}</span>)}
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-8">
          <div className="ai-border glass-card p-6 flex flex-col gap-4 relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 w-16 h-16 bg-primary/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="w-5 h-5" />
              <h4 className="text-[10px] font-bold uppercase tracking-widest">AI Insight</h4>
            </div>
            <p className="text-lg font-bold text-on-surface">Reduce food expenses by 15% to reach your goal.</p>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Switching to group-meal prep could save you ~{formatCurrency(7000)}/month based on current eating habits.
            </p>
            <button className="flex items-center gap-1 text-primary text-xs font-bold hover:gap-2 transition-all mt-2">
              View analysis <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-outline-variant/10 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-tertiary-container">
              <PiggyBank className="w-5 h-5" />
              <h4 className="text-[10px] font-bold uppercase tracking-widest">Potential Saving</h4>
            </div>
            <p className="text-lg font-bold text-on-surface">You have {formatCurrency(3500)} in unoptimized recurring subscriptions.</p>
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '66%' }}
                transition={{ duration: 1 }}
                className="bg-tertiary-container h-full rounded-full shadow-[0_0_8px_rgba(34,134,51,0.2)]" 
              />
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest rounded-3xl p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <h3 className="text-xl font-bold text-on-surface mb-8">Spending by Category</h3>
          <div className="flex items-center gap-12">
            <div className="relative w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-on-surface">{formatCurrency(245000)}</span>
                <span className="text-[10px] text-secondary font-bold uppercase tracking-widest">Total</span>
              </div>
            </div>
            <div className="flex-1 space-y-4">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm font-medium text-on-surface-variant">{cat.name}</span>
                  </div>
                  <span className="text-sm font-bold text-on-surface">{cat.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Budget Health */}
        <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-3xl p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-on-surface">Budget Health</h3>
            <button className="text-primary text-sm font-bold hover:underline">Edit Goals</button>
          </div>
          <div className="space-y-8">
            {[
              { name: 'Shared Apartment Fund', current: 120000, total: 150000, color: 'bg-primary' },
              { name: 'Entertainment Cap', current: 15000, total: 20000, color: 'bg-primary-container' },
              { name: 'Travel Savings', current: 40000, total: 200000, color: 'bg-outline-variant' }
            ].map((budget) => (
              <div key={budget.name} className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-on-surface">{budget.name}</span>
                  <span className="text-secondary font-bold tracking-tight">{formatCurrency(budget.current)} / {formatCurrency(budget.total)}</span>
                </div>
                <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(budget.current / budget.total) * 100}%` }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    className={cn("h-full rounded-full", budget.color)} 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
