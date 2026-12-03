'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Compass, 
  Waves, 
  RotateCcw, 
  Plus, 
  User as UserIcon, 
  LogOut, 
  ShieldCheck, 
  ChevronDown,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import { regattaService } from '@/lib/supabase/service';
import LoginModal from './LoginModal';
import CreateRegattaModal from './CreateRegattaModal';

export default function Navbar() {
  const pathname = usePathname();
  const { user, isLoggedIn, logout } = useAuth();
  
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const handleResetData = () => {
    if (confirm('Reset all demo regattas, entries, and results back to original test state?')) {
      regattaService.resetDemoData();
      window.location.reload();
    }
  };

  const navItems = [
    { href: '/', label: 'Regatta Calendar & Events', icon: Compass },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/90 border-b border-slate-200 text-slate-900 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Brand Logo */}
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
                <Waves className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-black text-xl tracking-tight text-slate-950">ZAIL</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200">
                    Regatta Admin
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">Scoring, Race Control & Administration</p>
              </div>
            </Link>

            {/* Public Sailor Navigation */}
            <nav className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-slate-100 text-slate-950 font-bold border border-slate-200 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-sky-600" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {/* Show "My Regattas" if logged in */}
              {isLoggedIn && (
                <Link
                  href="/my-regattas"
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                    pathname === '/my-regattas'
                      ? 'bg-amber-50 text-amber-900 border border-amber-200 font-bold shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-amber-600" />
                  <span>My Regattas</span>
                </Link>
              )}
            </nav>

            {/* Action & Auth Buttons */}
            <div className="flex items-center space-x-2.5">
              
              {/* Reset Demo Button (Only visible if mock data is explicitly enabled) */}
              {process.env.NEXT_PUBLIC_ENABLE_MOCK_DATA === 'true' && (
                <button
                  onClick={handleResetData}
                  title="Reset demo data to initial state"
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl text-xs flex items-center space-x-1 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="hidden lg:inline text-xs font-semibold">Reset</span>
                </button>
              )}

              {/* Create Regatta Button */}
              <button
                onClick={() => setIsCreateOpen(true)}
                className="hidden sm:flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold transition-all shadow-sm"
              >
                <Plus className="w-4 h-4 text-sky-400" />
                <span>Create Regatta</span>
              </button>

              {/* Auth Area */}
              {isLoggedIn && user ? (
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-all text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-xs text-slate-900">
                      {user.clubShort || user.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="hidden sm:block text-left">
                      <div className="text-xs font-bold text-slate-900 line-clamp-1">{user.name}</div>
                      <div className="text-[10px] text-slate-500">{user.clubShort || 'Race Officer'}</div>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
                      <div className="px-4 py-2 border-b border-slate-100 text-xs">
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="text-slate-500 text-[11px]">{user.club}</div>
                      </div>

                      <Link
                        href="/my-regattas"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center space-x-2 px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-950 font-medium"
                      >
                        <LayoutDashboard className="w-4 h-4 text-amber-600" />
                        <span>My Regattas & RCO</span>
                      </Link>

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsCreateOpen(true);
                        }}
                        className="w-full flex items-center space-x-2 px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-950 font-medium"
                      >
                        <Plus className="w-4 h-4 text-sky-600" />
                        <span>Create New Regatta</span>
                      </button>

                      <div className="border-t border-slate-100 my-1" />

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center space-x-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors font-semibold"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setIsLoginOpen(true)}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 text-xs font-bold shadow-md shadow-sky-600/20 transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Organizer Login</span>
                </button>
              )}

            </div>

          </div>
        </div>
      </header>

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
      />

      {/* Create Regatta Modal */}
      <CreateRegattaModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </>
  );
}

