'use client';

import React, { useState } from 'react';
import { useAuth, DEMO_USERS } from '@/lib/auth/auth-context';
import { X, ShieldCheck, UserCheck, Anchor, KeyRound, Building, Mail, User } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { login, loginAsCustom } = useAuth();
  const isMockEnabled = process.env.NEXT_PUBLIC_ENABLE_MOCK_DATA === 'true';
  const [activeTab, setActiveTab] = useState<'demo' | 'custom'>(isMockEnabled ? 'demo' : 'custom');
  
  // Custom Form State
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customClub, setCustomClub] = useState('');

  if (!isOpen) return null;

  const handleSelectDemo = (userId: string) => {
    login(userId);
    onClose();
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName) return;
    loginAsCustom(customName, customEmail, customClub);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl text-slate-900 relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Anchor className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Organizer / Race Officer Login</h2>
            <p className="text-xs text-slate-500">
              Sign in to create your own regattas and manage races as a Race Officer.
            </p>
          </div>
        </div>

        {/* Tabs (Only if mock/demo data is enabled) */}
        {isMockEnabled && (
          <div className="flex rounded-xl bg-slate-50 p-1 border border-slate-300 mb-6">
            <button
              onClick={() => setActiveTab('demo')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'demo'
                  ? 'bg-sky-600 text-slate-900 shadow-md'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              1-Click Demo Accounts
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'custom'
                  ? 'bg-sky-600 text-slate-900 shadow-md'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Club / Organizer Account
            </button>
          </div>
        )}

        {/* TAB 1: DEMO ACCOUNTS */}
        {isMockEnabled && activeTab === 'demo' && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Select an existing regatta organizer:
            </p>
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.id}
                onClick={() => handleSelectDemo(demo.id)}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-300 hover:border-sky-500/40 transition-all text-left group"
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-700 flex items-center justify-center font-bold text-sky-400 border border-slate-300">
                    {demo.clubShort}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 group-hover:text-sky-300 transition-colors">
                      {demo.name}
                    </div>
                    <div className="text-xs text-slate-500">{demo.club}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
                    Race Officer
                  </span>
                  <UserCheck className="w-4 h-4 text-slate-500 group-hover:text-sky-400" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* TAB 2: CUSTOM FORM */}
        {activeTab === 'custom' && (
          <form onSubmit={handleCustomSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Your Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Sailing Club *
              </label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  required
                  placeholder="Club name"
                  value={customClub}
                  onChange={(e) => setCustomClub(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 font-bold text-sm shadow-lg shadow-sky-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In as Race Officer</span>
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-slate-300/80 text-center text-xs text-slate-500">
          Note: Guests and competitors can browse results, entry lists, and official notices without signing in.
        </div>

      </div>
    </div>
  );
}
