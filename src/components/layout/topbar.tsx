'use client';

import { useAuth } from '@/lib/hooks/use-auth';

export function Topbar({ title = 'Culinary Central', searchPlaceholder = 'Search...' }: {
  title?: string;
  searchPlaceholder?: string;
}) {
  const { user } = useAuth();

  return (
    <header className="flex justify-between items-center w-full h-16 px-gutter-mobile md:px-gutter-desktop sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
      <h2 className="font-headline-md text-headline-md font-bold text-primary">{title}</h2>
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
            placeholder={searchPlaceholder}
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button className="tap-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container rounded-full relative">
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full"></span>
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-border-subtle">
          <div className="text-right hidden sm:block">
            <p className="font-label-md text-label-md text-on-surface">{user?.role === 'admin' ? 'Admin' : 'Manager'}</p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary font-bold">
            {user?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
          </div>
        </div>
      </div>
    </header>
  );
}
