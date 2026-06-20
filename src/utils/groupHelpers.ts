export const GROUP_CATEGORIES = ['Trip', 'Roommates', 'Friends', 'Family', 'Office', 'Event'] as const;

export const categoryStyle: Record<string, { icon: string; color: string; bg: string }> = {
  Trip: { icon: 'Plane', color: 'text-primary', bg: 'bg-secondary-container' },
  Roommates: { icon: 'Home', color: 'text-primary', bg: 'bg-primary-container/20' },
  Friends: { icon: 'Users', color: 'text-tertiary-container', bg: 'bg-tertiary/10' },
  Family: { icon: 'Heart', color: 'text-error', bg: 'bg-error-container/30' },
  Office: { icon: 'Briefcase', color: 'text-on-surface', bg: 'bg-surface-container-high' },
  Event: { icon: 'PartyPopper', color: 'text-primary', bg: 'bg-secondary-container' },
};

export const avatarUrl = (name: string, image?: string | null) =>
  image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;
