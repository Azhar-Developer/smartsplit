import { LucideIcon } from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

export interface ActivityItem {
  id: string;
  title: string;
  group: string;
  time: string;
  amount: number;
  type: 'owe' | 'owed' | 'settled';
  category: 'restaurant' | 'utility' | 'travel' | 'entertainment' | 'other';
}

export interface Group {
  id: string;
  name: string;
  description: string;
  balance: number;
  status: 'settled' | 'pending' | 'ongoing';
  members: string[];
  icon: LucideIcon;
  pendingCount?: number;
}
