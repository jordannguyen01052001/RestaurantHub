import { Sidebar } from './sidebar';
import { BottomNav } from './bottom-nav';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:ml-64 min-h-screen flex flex-col pb-20 md:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
