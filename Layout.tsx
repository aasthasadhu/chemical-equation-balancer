import { motion } from 'framer-motion';
import { FlaskConical, LayoutDashboard, Calculator, Grid3x3, History, Info } from 'lucide-react';
import { useRoute, navigate, Route } from '@/lib/router';

const NAV: { id: Route; label: string; icon: typeof FlaskConical }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'balancer', label: 'Balancer', icon: Calculator },
  { id: 'matrix', label: 'Matrix Analysis', icon: Grid3x3 },
  { id: 'history', label: 'History', icon: History },
  { id: 'about', label: 'About', icon: Info },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const route = useRoute();
  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-ink">
      {/* Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-r border-slate-200 bg-white">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-3 px-6 py-6 text-left"
        >
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-glow">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight">Chemical Equation Balancer</div>
            <div className="text-xs text-muted">Linear algebra engine</div>
          </div>
        </button>

        <nav className="mt-2 flex-1 px-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl bg-brand-50"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px]" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-5 text-xs text-muted">
          <div className="font-medium text-slate-500">v1.0 · Built with Linear Algebra</div>
          <div className="mt-1">Null-space based balancing</div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => navigate('dashboard')} className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
              <FlaskConical className="h-4 w-4" />
            </div>
            <span className="font-bold text-sm">Chemical Equation Balancer</span>
          </button>
        </div>
        <nav className="flex overflow-x-auto scrollbar-slim px-2 pb-2 gap-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                  active ? 'bg-brand-50 text-brand-700' : 'text-slate-600'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <main className="flex-1 min-w-0 pt-20 md:pt-0">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-8 md:py-12">{children}</div>
      </main>
    </div>
  );
}
