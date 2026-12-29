// The reminders that are planned but not built yet. Each has a menu item and a "Coming soon" page.
import type { IconName } from './components/icons';

export const planned: { kind: string; label: string; icon: IconName; text: string }[] = [
  {
    kind: 'tolls',
    label: 'Tolls & E-ZPass',
    icon: 'road',
    text: 'Reminders about unpaid tolls and your E-ZPass.',
  },
  {
    kind: 'registration',
    label: 'Registration renewal',
    icon: 'document',
    text: 'A reminder before your registration runs out.',
  },
  {
    kind: 'insurance',
    label: 'Insurance expiration',
    icon: 'shield',
    text: 'A reminder before your insurance runs out.',
  },
  {
    kind: 'inspection',
    label: 'Vehicle inspection',
    icon: 'checklist',
    text: 'A reminder before your next inspection.',
  },
];
