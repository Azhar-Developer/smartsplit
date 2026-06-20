import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '../utils/formatCurrency';
import api from '@/lib/axios';

export default function Dashboard() {
  const [stats, setStats] = useState([
    { label: 'Total Balance', value: formatCurrency(0), trend: '', icon: 'TrendingUp', color: 'text-primary' },
    { label: 'You Owe', value: formatCurrency(0), trend: '', icon: 'ArrowUpRight', color: 'text-error' },
    { label: 'You are Owed', value: formatCurrency(0), trend: '', icon: 'ArrowDownRight', color: 'text-tertiary-container' },
  ]);
  const [activities, setActivities] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);

  useEffect(() => {
    api.get('/dashboard/stats').then(({ data }) => {
      setStats([
        { label: 'Total Balance', value: formatCurrency(data.balance), trend: 'from last month', icon: 'TrendingUp', color: 'text-primary' },
        { label: 'You Owe', value: formatCurrency(data.owe), trend: 'active groups', icon: 'ArrowUpRight', color: 'text-error' },
        { label: 'You are Owed', value: formatCurrency(data.owed), trend: 'pending', icon: 'ArrowDownRight', color: 'text-tertiary-container' },
      ]);
    }).catch(console.error);

    api.get('/activities').then(({ data }) => setActivities(data)).catch(console.error);
    api.get('/groups').then(({ data }) => {
       setGroups(data.slice(0, 2).map((g: any) => ({
           name: g.name, 
           progress: g.pending_count > 0 ? 30 : 100, 
           color: g.is_primary ? 'bg-primary' : 'bg-tertiary-container'
       })));
    }).catch(console.error);
  }, []);

  const getIcon = (name: string) => (Icons as any)[name] || Icons.Circle;

  return (
    <div className="space-y-8">
      {/* Summary Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => {
          const Icon = getIcon(stat.icon);
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-surface-container-lowest p-6 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-outline-variant/10"
            >
              <span className="text-secondary text-sm font-medium">{stat.label}</span>
              <h3 className={cn("text-3xl font-bold mt-2", stat.color)}>{stat.value}</h3>
              <div className="flex items-center gap-1 mt-2 text-secondary text-xs">
                <Icon className="w-3.5 h-3.5" />
                <span>{stat.trend}</span>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* AI Insight Section */}
      <section className="ai-border glass-card p-8 overflow-hidden relative group">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex gap-6 items-start">
            <div className="bg-primary/10 p-3 rounded-full flex items-center justify-center">
              <Icons.Sparkles className="w-6 h-6 text-primary" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-bold text-on-surface">Intelligent Spending Insight</h4>
              <p className="text-on-surface-variant max-w-xl text-sm leading-relaxed">
                You spent 20% more on dining this week compared to your average. Most of this came from the "Weekend Trip" group expenses.
              </p>
            </div>
          </div>
          <button className="bg-primary text-white px-8 py-3 rounded-full font-bold shadow-lg hover:opacity-90 transition-all active:scale-95 whitespace-nowrap">
            View Analysis
          </button>
        </div>
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
      </section>

      {/* Bottom Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity List */}
        <div className="lg:col-span-2 bg-surface-container-lowest p-8 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <div className="flex justify-between items-center mb-8">
            <h4 className="text-lg font-bold text-on-surface">Recent Activity</h4>
            <button className="text-primary text-sm font-bold hover:underline">See All</button>
          </div>
          <div className="space-y-6">
            {activities.length === 0 && <p className="text-secondary text-sm">No recent activities.</p>}
            {activities.map((activity) => {
              const Icon = getIcon(activity.icon_name || 'Activity');
              return (
                <div key={activity.id} className="flex items-center justify-between group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
                      activity.category === 'restaurant' && "bg-secondary-container text-primary",
                      activity.category === 'utility' && "bg-tertiary-container/10 text-tertiary-container",
                      activity.category === 'travel' && "bg-surface-container-highest text-secondary",
                      !['restaurant','utility','travel'].includes(activity.category) && "bg-surface-container-high text-on-surface"
                    )}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-on-surface group-hover:text-primary transition-colors">{activity.title}</p>
                      <p className="text-xs text-secondary mt-0.5">{activity.group_name || 'Personal'} • {activity.time_label}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-on-surface">{formatCurrency(activity.amount)}</p>
                    {Number(activity.owe) > 0 && <p className="text-xs text-error font-medium">You owe {formatCurrency(activity.owe)}</p>}
                    {Number(activity.owed) > 0 && <p className="text-xs text-tertiary-container font-medium">Owed to you {formatCurrency(activity.owed)}</p>}
                    {activity.settled ? <p className="text-xs text-primary font-medium">Settled</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Groups & AI Card */}
        <div className="space-y-8">
          <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
            <h4 className="text-lg font-bold text-on-surface mb-6">Active Groups</h4>
            <div className="space-y-5">
              {groups.length === 0 && <p className="text-secondary text-sm">No active groups.</p>}
              {groups.map((group) => (
                <div key={group.name} className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-bold">{group.name}</span>
                    <span className="text-secondary text-xs">{group.progress}% Settled</span>
                  </div>
                  <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${group.progress}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className={cn("h-full rounded-full", group.color)} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-primary p-8 rounded-2xl shadow-lg text-white relative overflow-hidden group">
            <div className="relative z-10">
              <Icons.Zap className="w-8 h-8 mb-4 text-white/80" />
              <h5 className="text-lg font-bold mb-2">AI Savings Plan</h5>
              <p className="text-sm text-white/80 mb-6 leading-relaxed">
                You could save {formatCurrency(12000)}/month by consolidating subscriptions with Housemates.
              </p>
              <button className="w-full bg-white text-primary py-3 rounded-xl font-bold hover:bg-white/90 transition-colors">
                Enable Auto-Split
              </button>
            </div>
            <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:scale-110 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
}
