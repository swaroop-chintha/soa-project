import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AIChatWidget } from '../components/ai-chat/AIChatWidget';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  ScrollText,
  Shield,
  LogOut,
  ShieldCheck,
  ChevronRight,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X
} from 'lucide-react';

const STORAGE_KEY = 'aegis_dba_sidebar_collapsed';

export const DbaLayout: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Persistent sidebar collapse state
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Mobile drawer state
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch (e) {
        console.error('Failed to save sidebar state to localStorage', e);
      }
      return next;
    });
  };

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { label: 'Overview', path: '/dba/dashboard', icon: LayoutDashboard },
    { label: 'Create Administrator', path: '/dba/admins/create', icon: UserPlus },
    { label: 'Current Administrators', path: '/dba/admins', icon: Users },
    { label: 'Audit Logs', path: '/dba/audit-logs', icon: ScrollText },
    { label: 'Security & Settings', path: '/dba/security', icon: Shield },
  ];

  // Specific path matching to prevent /dba/admins/create from activating /dba/admins
  const isItemActive = (path: string): boolean => {
    const current = location.pathname;
    if (path === '/dba/admins/create') {
      return current === '/dba/admins/create';
    }
    if (path === '/dba/admins') {
      return (
        current === '/dba/admins' ||
        (current.startsWith('/dba/admins/') && current !== '/dba/admins/create')
      );
    }
    if (path === '/dba/dashboard') {
      return current === '/dba/dashboard' || current === '/dba';
    }
    return current === path || current.startsWith(path + '/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-[#30264A] transition-all px-4 ${
          isCollapsed ? 'justify-between md:justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div
            className="w-9 h-9 rounded-xl bg-[#30264A] flex items-center justify-center border border-[#5B4886] shrink-0"
            title="Aegis Console"
          >
            <Database className="w-5 h-5 text-[#8B7CE8]" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 transition-opacity duration-200">
              <div className="font-bold text-sm tracking-wide text-white truncate">AEGIS CONSOLE</div>
              <div className="text-[10px] text-[#8B7CE8] font-semibold tracking-wider uppercase truncate">
                DBA Authority
              </div>
            </div>
          )}
        </div>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-[#C5BFD6] hover:bg-[#30264A] hover:text-white transition-colors"
          aria-label="Close mobile menu"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Desktop collapse toggle button */}
        {!isCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden md:flex p-1.5 rounded-lg text-[#C5BFD6] hover:bg-[#30264A] hover:text-white transition-colors shrink-0"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4 text-[#8B7CE8]" />
          </button>
        )}
      </div>

      {/* Collapsed top toggle button row for desktop */}
      {isCollapsed && (
        <div className="hidden md:flex justify-center pt-2">
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg text-[#C5BFD6] hover:bg-[#30264A] hover:text-white transition-colors"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4 text-[#8B7CE8]" />
          </button>
        </div>
      )}

      {/* DBA Profile Badge (Shield icon only, no username or role text) */}
      <div
        className={`my-3 bg-[#30264A]/70 rounded-xl border border-[#5B4886]/40 flex items-center justify-center transition-all ${
          isCollapsed ? 'mx-2.5 p-2.5' : 'mx-4 p-3'
        }`}
        title="DBA Authority"
      >
        <div className="w-8 h-8 rounded-lg bg-[#5B4886] flex items-center justify-center text-white shrink-0 shadow-sm">
          <ShieldCheck className="w-4.5 h-4.5 text-[#F0EDFF]" />
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto">
        {!isCollapsed ? (
          <div className="px-3 pt-2 pb-1.5 text-[10px] font-bold text-[#8C849E] uppercase tracking-wider">
            DBA Management
          </div>
        ) : (
          <div className="h-2 border-b border-[#30264A]/60 my-1 mx-2"></div>
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileOpen(false)}
              title={isCollapsed ? item.label : undefined}
              className={`relative flex items-center rounded-xl transition-all ${
                isCollapsed
                  ? 'justify-center w-full py-2.5'
                  : 'justify-between px-3.5 py-2.5 text-xs font-medium'
              } ${
                active
                  ? 'bg-[#5B4886] text-white shadow-md font-semibold'
                  : 'text-[#C5BFD6] hover:bg-[#30264A] hover:text-white'
              }`}
            >
              {/* Active accent indicator for collapsed view */}
              {isCollapsed && active && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#8B7CE8]"></span>
              )}

              <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
                <Icon className={`shrink-0 ${isCollapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </div>

              {!isCollapsed && (
                <ChevronRight className={`w-3.5 h-3.5 ${active ? 'opacity-90' : 'opacity-40'}`} />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer / Sign Out */}
      <div className={`border-t border-[#30264A] transition-all ${isCollapsed ? 'p-2' : 'p-4'}`}>
        <button
          onClick={handleSignOut}
          title={isCollapsed ? 'Sign Out' : undefined}
          className={`flex items-center rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/20 hover:text-white transition-all ${
            isCollapsed
              ? 'justify-center w-full py-2.5'
              : 'w-full gap-2.5 px-3.5 py-2.5'
          }`}
        >
          <LogOut className={`shrink-0 ${isCollapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6FA] flex overflow-x-hidden">
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-[#1E192D] text-white border-r border-[#30264A] transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1E192D] text-white border-r border-[#30264A] transform transition-transform duration-200 ease-in-out md:hidden ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#E5E1F0] px-4 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-[#5B4886] hover:bg-[#F0EDFF] border border-[#D5CCF5] transition-colors"
              aria-label="Open mobile navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-xs font-semibold text-[#5B4886] uppercase tracking-wider truncate">
              Aegis Claims System
            </span>
            <span className="text-[#8C849E] hidden sm:inline">&bull;</span>
            <span className="text-xs text-[#6B6280] font-medium hidden sm:inline truncate">
              Database Administrator Secure Governance
            </span>
          </div>

          {/* User Email & Sign Out (No MFA Authenticated indicator) */}
          <div className="flex items-center gap-3 md:gap-4 shrink-0">
            <div className="text-xs font-semibold text-[#211D2B] bg-[#F7F6FA] px-3 py-1.5 rounded-lg border border-[#E5E1F0]">
              maheshpavan811@gmail.com
            </div>
            <button
              onClick={handleSignOut}
              className="px-3.5 py-1.5 text-xs font-medium text-[#5B4886] hover:bg-[#F0EDFF] rounded-lg transition-colors border border-[#D5CCF5]"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Routed Page Content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          <Outlet />
        </main>

        {/* Role-Aware DBA Intelligence Widget */}
        <AIChatWidget />
      </div>
    </div>
  );
};
