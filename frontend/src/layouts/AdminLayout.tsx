import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogoIcon } from '../components/LogoIcon';
import { AIChatWidget } from '../components/ai-chat/AIChatWidget';
import {
  LayoutDashboard,
  FileCheck,
  Shield,
  PlusCircle,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Claims Sanctioning', path: '/admin/claims', icon: FileCheck },
    { label: 'Policy Portfolio', path: '/admin/policies', icon: Shield },
    { label: 'Issue New Policy', path: '/admin/policies/new', icon: PlusCircle },
    { label: 'Customer Directory', path: '/admin/customers', icon: Users },
    { label: 'Executive Analytics', path: '/admin/analytics', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6FA] flex flex-col font-sans text-[#211D2B]">
      <div className="flex flex-1">
        {/* Desktop Admin Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#1E192D] text-white fixed inset-y-0 left-0 z-30 shadow-xl border-r border-[#30264A]">
          {/* Brand & Admin Badge */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-[#342A4F]">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#5B4886] flex items-center justify-center text-white p-1.5 shadow-inner">
                <LogoIcon size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base tracking-tight leading-none text-white">Aegis Admin</span>
                <span className="text-[10px] text-[#A69EBF] tracking-wider uppercase font-semibold mt-0.5">Insurance Ops</span>
              </div>
            </Link>
          </div>

          {/* Quick Create Policy CTA */}
          <div className="p-4 pb-2">
            <Link
              to="/admin/policies/new"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B4886] hover:bg-[#6D57A0] text-white text-sm font-semibold shadow transition-all cursor-pointer"
            >
              <PlusCircle size={16} />
              <span>Issue Policy</span>
            </Link>
          </div>

          {/* Admin Nav Items */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-[#5B4886] text-white font-semibold shadow-xs'
                      : 'text-[#B8B1CE] hover:text-white hover:bg-[#2A2242]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} className={isActive ? 'text-white' : 'text-[#8B7CE8]'} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight size={14} className="text-[#D4C7F5]" />}
                </NavLink>
              );
            })}
          </nav>

          {/* Admin User Footer & Logout */}
          <div className="p-4 border-t border-[#342A4F] bg-[#191426]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#5B4886] flex items-center justify-center text-xs font-bold text-white uppercase border border-[#8B7CE8]">
                  {user?.username?.slice(0, 2) || 'AD'}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">{user?.username || 'admin'}</p>
                  <p className="text-[10px] text-[#A69EBF] uppercase">ROLE_ADMIN</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Log out of Admin Portal"
                className="p-1.5 rounded-lg text-[#B8B1CE] hover:text-rose-400 hover:bg-[#2A2242] transition-colors cursor-pointer"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Admin Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 bg-[#1E192D] text-white shadow-2xl flex flex-col z-50">
              <div className="h-16 flex items-center justify-between px-6 border-b border-[#342A4F]">
                <div className="flex items-center gap-2">
                  <LogoIcon size={20} />
                  <span className="font-bold text-base">Aegis Admin</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-[#B8B1CE]">
                  <X size={20} />
                </button>
              </div>
              <nav className="flex-1 px-4 py-4 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-[#5B4886] text-white' : 'text-[#B8B1CE] hover:bg-[#2A2242]'
                      }`
                    }
                  >
                    <item.icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
              <div className="p-4 border-t border-[#342A4F]">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-rose-400 hover:bg-rose-500/10 rounded-lg text-sm font-medium"
                >
                  <LogOut size={16} />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
          {/* Top Admin Bar */}
          <header className="h-16 bg-white border-b border-[#EAE6F2] sticky top-0 z-20 px-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#5B4886] hover:bg-[#F0EDFF]"
              >
                <Menu size={20} />
              </button>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-[#30264A]">Aegis Claims Management Console</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs text-[#777181] hover:text-rose-600 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">{children}</main>

          {/* Role-Aware AI Copilot */}
          <AIChatWidget />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
