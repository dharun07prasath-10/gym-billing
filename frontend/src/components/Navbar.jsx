import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BattleLogo } from './BattleLogo';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Calendar,
  UserCheck,
  Bot,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.user_type === 'admin' || user?.role === 'Owner' || user?.role === 'System Administrator';

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/members', label: 'Members', icon: Users },
    { to: '/billing', label: 'Billing & Invoices', icon: CreditCard },
    { to: '/memberships', label: 'Plans & Renewals', icon: Calendar },
    ...(isAdmin ? [{ to: '/coaches', label: 'Coach Management', icon: UserCheck }] : []),
    ...(isAdmin ? [{ to: '/settings', label: 'Settings', icon: Settings }] : []),
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0d0d0d]/95 backdrop-blur-md border-b border-[#222222] px-4 lg:px-8 py-3 flex items-center justify-between">
        {/* Logo (Desktop & Mobile Nav) */}
        <Link to="/dashboard" className="flex items-center">
          <BattleLogo variant="sidebar" sizeOverride={38} showTagline={true} />
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs lg:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-red-600/15 text-red-500 border border-red-500/30'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={16} className={active ? 'text-red-500' : 'text-gray-400'} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Badge & Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-white tracking-wide">
              {user?.full_name || user?.username}
            </span>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-red-500">
              {user?.role || 'Staff'}
            </span>
          </div>

          <button
            onClick={logout}
            title="Log Out"
            className="hidden sm:flex items-center justify-center p-2 rounded-lg bg-white/5 hover:bg-red-600/20 text-gray-300 hover:text-red-400 transition border border-white/5"
          >
            <LogOut size={16} />
          </button>

          {/* Mobile hamburger toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg bg-white/5 text-gray-200 hover:text-white border border-white/10"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/80 backdrop-blur-sm flex flex-col justify-between">
          <div className="bg-[#0f0f0f] border-b border-[#262626] p-4 flex items-center justify-between">
            <BattleLogo variant="default" sizeOverride={36} showTagline={true} />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-lg bg-white/5 text-gray-300 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1 bg-[#0f0f0f]">
            {/* User Profile Card */}
            <div className="p-3 mb-4 rounded-xl bg-gradient-to-r from-red-950/40 to-black border border-red-900/40 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">{user?.full_name}</p>
                <p className="text-xs text-red-400 font-medium">@{user?.username} • {user?.role}</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-600/30 text-red-300 border border-red-500/40">
                Active
              </span>
            </div>

            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-900/30'
                      : 'text-gray-200 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-500" />
                </Link>
              );
            })}
          </div>

          <div className="p-4 bg-[#0a0a0a] border-t border-[#222222]">
            <button
              onClick={logout}
              className="w-full py-3 px-4 rounded-xl bg-red-600/15 hover:bg-red-600/25 text-red-400 border border-red-600/30 font-semibold flex items-center justify-center gap-2"
            >
              <LogOut size={18} />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

