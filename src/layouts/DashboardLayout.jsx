import {
  ChevronsRight,
  FileWarning,
  HandHeart,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  MoreVertical,
  PackageSearch,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import BrandLogo from '../assets/BrandLogo';
import NotificationBell from '../components/NotificationBell';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { unreadMessages, latestToast, dismissToast } = useSocket();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const navigate = useNavigate();

  const firstName = (user?.name || 'User').split(' ')[0];
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch },
    { to: '/complaints', label: 'Complaints', icon: FileWarning },
    { to: '/volunteers', label: 'Volunteers', icon: HandHeart },
    {
      to: '/messages',
      label: 'Messages',
      icon: MessageSquare,
      badge: unreadMessages > 0 ? unreadMessages : null,
    },
    ...(user?.role === 'admin'
      ? [{ to: '/admin/users', label: 'Campus Roster', icon: Users }]
      : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = headerSearch.trim();
    if (!q) return;
    navigate(`/lost-found?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#191919] text-white w-[250px] px-5 py-7 select-none">
      <div className="flex items-center justify-between px-2 mb-9">
        <NavLink to="/" onClick={() => setMobileOpen(false)}>
          <BrandLogo variant="dark" />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#9F9F9F] hover:text-white p-1"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-[6px] text-[14px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#299D91] text-white'
                    : 'text-[#9F9F9F] hover:text-white hover:bg-white/5'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge != null && (
                <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded bg-white/15 text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="pt-5 mt-5 border-t border-white/10 space-y-4">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[6px] text-[14px] font-medium text-[#D1D5DB] bg-[#262626] hover:bg-[#323232] hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          <span>Logout</span>
        </button>

        <div className="flex items-center justify-between gap-2.5 px-1 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar user={user} size="sm" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white truncate">{user?.name}</p>
              <NavLink
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="text-[11px] text-[#9F9F9F] hover:text-[#299D91] transition-colors block"
              >
                View profile · {user?.role}
              </NavLink>
            </div>
          </div>
          <NavLink
            to="/settings"
            onClick={() => setMobileOpen(false)}
            className="text-[#9F9F9F] hover:text-white p-1"
            aria-label="Account settings"
          >
            <MoreVertical className="w-4 h-4" />
          </NavLink>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar matching Figma 104 */}
        <header className="sticky top-0 z-30 bg-[#F4F5F7]/95 backdrop-blur-sm border-b border-[#E8E8E8] px-4 sm:px-8 py-4">
          <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-10 h-10 rounded-lg bg-white border border-[#ECEEEF] flex items-center justify-center text-[#191919]"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 flex-wrap min-w-0">
                <h1 className="text-[18px] sm:text-[20px] font-bold text-[#191919] whitespace-nowrap">
                  Hello {firstName}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[#878787] whitespace-nowrap">
                  <ChevronsRight className="w-4 h-4 text-[#9F9F9F]" />
                  {todayFormatted}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <NotificationBell />
              <form onSubmit={handleSearchSubmit} className="hidden sm:block relative">
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search here"
                  className="w-[210px] md:w-[270px] h-10 pl-4 pr-10 rounded-lg bg-white border border-[#ECEEEF] text-sm text-[#191919] placeholder:text-[#9F9F9F] focus:outline-none focus:border-[#299D91] transition-colors"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#878787] hover:text-[#299D91] cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* Live Real-Time Toast Banner */}
        {latestToast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#191919] text-white rounded-xl shadow-xl border border-white/10 p-4 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#299D91]">{latestToast.title}</p>
              <p className="text-xs text-[#E5E7EB] mt-0.5 line-clamp-2">{latestToast.message}</p>
              {latestToast.link && (
                <button
                  type="button"
                  onClick={() => {
                    dismissToast();
                    navigate(latestToast.link);
                  }}
                  className="text-xs font-medium text-white underline mt-1.5 cursor-pointer"
                >
                  View update
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-[#9F9F9F] hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-6">
          <div className="max-w-[1360px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
