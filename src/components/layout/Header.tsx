import React from 'react';
import { HelpCircle, Bot } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="fixed top-0 right-0 left-80 h-16 bg-white/80 backdrop-blur-xl border-b border-outline-variant/10 z-40 flex items-center justify-between px-10">
      <h2 className="text-sm font-bold text-secondary uppercase tracking-[0.2em]">{title}</h2>
      
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4">
          <NotificationBell />
          <button className="text-secondary hover:text-primary transition-colors">
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
        
        <div className="h-8 w-px bg-outline-variant"></div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-tertiary-container/10 rounded-full border border-tertiary-container/20">
            <Bot className="w-4 h-4 text-tertiary-container" />
            <span className="text-[10px] font-bold text-tertiary-container uppercase tracking-tight">AI Active</span>
          </div>
        </div>
      </div>
    </header>
  );
}
