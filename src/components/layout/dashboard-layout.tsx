import { Sidebar } from './sidebar';
import { BottomNav } from './bottom-nav';
import { Topbar } from './topbar';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="md:ml-sidebar-width min-h-screen flex flex-col pb-20 md:pb-0">
        <Topbar />
        <main className="flex-1 flex flex-col">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
