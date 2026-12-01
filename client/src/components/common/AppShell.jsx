import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandMark from './BrandMark';
import Footer from './Footer';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Mic,
  Award,
  User,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Scorecards', path: '/interviews', icon: Award },
    ],
  },
  {
    label: 'Preparation',
    items: [
      { label: 'Resume Review', path: '/resume', icon: FileText },
      { label: 'Job Match', path: '/jd-analysis', icon: Briefcase },
    ],
  },
  {
    label: 'Practice',
    items: [
      { label: 'Interview Setup', path: '/interview/setup', icon: Mic },
      { label: 'Live Room', path: '/interview/studio', icon: Plus },
    ],
  },
];

export const AppShell = ({ children, title = '', maxWidth = 'max-w-6xl' }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 h-16 flex items-center justify-between border-b border-[#E5E2DA]">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded-md"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <div className="leading-none">
            <span className="font-semibold text-[15px] tracking-tight text-zinc-900 block">
              HireYou
            </span>
            <span className="text-[11px] text-zinc-500">Interview Prep</span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-[#E5E2DA]/60"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="p-3 pt-4">
        <Link
          to="/interview/setup"
          onClick={onNavigate}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors shadow-sm"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>New Mock Interview</span>
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-2.5 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-white text-zinc-900 shadow-sm border border-[#E5E2DA]'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-[#E5E2DA]/50'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-600' : 'text-zinc-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-[#E5E2DA] space-y-1">
        <Link
          to="/profile"
          onClick={onNavigate}
          className={`flex items-center gap-2.5 p-2 rounded-lg transition-colors ${
            isActive('/profile')
              ? 'bg-white border border-[#E5E2DA] shadow-sm'
              : 'hover:bg-[#E5E2DA]/50'
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center text-xs font-semibold uppercase shrink-0">
            {user?.name ? user.name.charAt(0) : 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-900 truncate">
              {user?.name || 'Candidate'}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              {user?.targetRole || 'Profile & Skills'}
            </p>
          </div>
          <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-zinc-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-[#EFECE6]/70 border-r border-[#E5E2DA] sticky top-0 h-screen print:hidden">
        <SidebarContent />
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-[#F7F6F2]/95 backdrop-blur border-b border-[#E5E2DA] px-4 flex items-center justify-between print:hidden">
        <Link to="/dashboard" className="flex items-center gap-2">
          <BrandMark className="w-6 h-6" />
          <span className="font-semibold text-sm text-zinc-900">HireYou</span>
        </Link>
        <div className="flex items-center gap-2">
          {title && <span className="text-xs text-zinc-500 hidden sm:inline">{title}</span>}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg border border-[#E5E2DA] bg-white text-zinc-700 hover:text-zinc-900"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-zinc-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#F7F6F2] border-r border-[#E5E2DA] h-full shadow-xl">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <main className="flex-1">
          <div className={`${maxWidth} w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8`}>
            {children}
          </div>
        </main>
        <Footer maxWidth={maxWidth} />
      </div>
    </div>
  );
};

export default AppShell;
