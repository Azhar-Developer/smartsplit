import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users,
  UserPlus,
  History as HistoryIcon, 
  BarChart2, 
  Settings, 
  Plus,
  Sparkles,
  LogOut
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '../../context/AuthContext';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Groups', href: '/groups', icon: Users },
  { name: 'Friends', href: '/friends', icon: UserPlus },
  { name: 'History', href: '/history', icon: HistoryIcon },
  { name: 'Analytics', href: '/analytics', icon: BarChart2 },
  { name: 'Settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
  onNewExpense?: () => void;
}

export function Sidebar({ onNewExpense }: SidebarProps) {
  const { user, logout } = useAuth();
  
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-80 bg-surface-container-lowest border-r border-outline-variant/30 flex flex-col py-10 z-50 overflow-y-auto">
      <div className="px-10 mb-12">
        <h1 className="text-2xl font-bold text-primary flex items-center gap-3 tracking-tight">
          <div className="w-10 h-10 bg-primary-container rounded-xl flex items-center justify-center shadow-lg ai-glow">
            <Sparkles className="w-6 h-6 text-white fill-white" />
          </div>
          SplitSmart
        </h1>
        <p className="text-[10px] text-secondary font-bold tracking-[0.2em] mt-3 uppercase ml-1">Intelligent Expenses</p>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                "flex items-center justify-between px-6 py-4 text-sm font-bold transition-all rounded-2xl group",
                isActive
                  ? "text-primary bg-primary-container/10 shadow-sm"
                  : "text-secondary hover:bg-surface-container-low hover:text-on-surface"
              )
            }
          >
            <div className="flex items-center gap-4">
              <item.icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
              {item.name}
            </div>
            <div className="opacity-0 group-[.active]:opacity-100 transition-opacity">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
            </div>
          </NavLink>
        ))}
      </nav>

      <div className="px-8 mt-auto space-y-8">
        <button 
          onClick={onNewExpense}
          className="w-full bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-[0_12px_24px_rgba(0,103,103,0.2)] hover:bg-opacity-95 transition-all active:scale-95 group"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          New Expense
        </button>

        <div className="pt-8 border-t border-outline-variant/30">
          <div className="flex items-center gap-4 bg-surface-container-low p-4 rounded-[2rem] border border-transparent hover:border-primary/20 transition-all">
            <div className="w-12 h-12 rounded-full border-2 border-white shadow-sm overflow-hidden shrink-0">
              <img 
                src={user?.profile_image || user?.profile_picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.full_name || 'User'}`} 
                alt="User profile" 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-on-surface truncate">{user?.full_name || 'User'}</p>
              <p className="text-[10px] text-primary font-bold font-mono tracking-wider truncate">
                {user?.unique_friend_id || '—'}
              </p>
            </div>
            <button 
              onClick={logout}
              className="text-error hover:text-error/80 p-2 rounded-full hover:bg-error/10 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
