'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShieldAlert, 
  Plus, 
  Award, 
  Calendar, 
  MapPin, 
  Users, 
  ArrowRight, 
  Radio, 
  Trash2, 
  ExternalLink,
  Flag,
  Layers,
  Trophy,
  ShieldCheck,
  Sailboat
} from 'lucide-react';
import { Regatta } from '@/lib/types';
import { regattaService, subscribeToRegattaStore } from '@/lib/supabase/service';
import { useAuth, DEMO_USERS } from '@/lib/auth/auth-context';
import { formatDateRange } from '@/lib/utils';
import CreateRegattaModal from '@/components/CreateRegattaModal';
import LoginModal from '@/components/LoginModal';

export default function MyRegattasPage() {
  const { user, isLoggedIn, login } = useAuth();
  const [allRegattas, setAllRegattas] = useState<Regatta[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const list = await regattaService.getRegattas();
      setAllRegattas(list);
    } catch (err) {
      console.error('Error loading regattas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToRegattaStore(() => {
      loadData();
    });
    return () => unsub();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete the regatta "${name}"?`)) {
      await regattaService.deleteRegatta(id);
    }
  };

  // Filter regattas for the current user
  const myRegattas = allRegattas.filter((r) => {
    if (!user) return false;
    if (r.organizerId === user.id) return true;
    if (r.organizerClub && user.club && r.organizerClub.toLowerCase() === user.club.toLowerCase()) return true;
    return false;
  });

  if (!isLoggedIn) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Race Officer Dashboard</h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto">
            Sign in as a Race Officer or sailing club to manage your own regattas, control start signals, and record results.
          </p>
        </div>

        {/* Demo Quick-Login Cards (Only if mock data enabled) */}
        {process.env.NEXT_PUBLIC_ENABLE_MOCK_DATA === 'true' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 max-w-2xl mx-auto">
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.id}
                onClick={() => login(demo.id)}
                className="p-4 rounded-2xl bg-white border border-slate-300 hover:border-sky-500/50 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-600/20 text-sky-400 flex items-center justify-center font-bold text-xs mb-3">
                  {demo.clubShort}
                </div>
                <div className="text-sm font-bold text-slate-900 group-hover:text-sky-300">
                  {demo.name}
                </div>
                <div className="text-xs text-slate-500">{demo.club}</div>
                <div className="mt-3 text-[11px] font-semibold text-sky-400">Sign in now →</div>
              </button>
            ))}
          </div>
        )}

        <div className="pt-4">
          <button
            onClick={() => setIsLoginOpen(true)}
            className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md transition-all"
          >
            Sign In / Register Account
          </button>
        </div>

        <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="bg-white border border-slate-300 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              {user?.club || 'Race Management (RCO)'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            My Regattas & Race Control
          </h1>
          <p className="text-sm text-slate-500 max-w-2xl">
            Here you can manage all regattas you are responsible for as a Race Officer or club administrator.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center justify-center space-x-2 px-6 py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-slate-900 font-bold text-sm shadow-xl shadow-sky-600/30 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Regatta</span>
        </button>
      </div>

      {/* Regatta Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Your Events ({myRegattas.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-300" />
            ))}
          </div>
        ) : myRegattas.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-3xl p-12 text-center text-slate-500 space-y-4">
            <Sailboat className="w-12 h-12 mx-auto text-slate-600" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">No Regattas Created Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create your first regatta now. You can choose between fleet racing (One-Design), Yardstick handicap, or German Sailing League format.
              </p>
            </div>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 text-xs font-bold shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Regatta</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myRegattas.map((r) => {
              const isLeague = r.type === 'league';
              const isYardstick = r.type === 'yardstick';

              return (
                <div
                  key={r.id}
                  className="bg-white border border-slate-300 hover:border-slate-300 rounded-2xl p-6 shadow-xl flex flex-col justify-between group transition-all"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between mb-3">
                      <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                        isLeague
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : isYardstick
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                      }`}>
                        {isLeague ? 'German Sailing League' : isYardstick ? 'Yardstick Handicap' : 'Fleet Racing'}
                      </span>

                      {r.status === 'live' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
                          LIVE
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-amber-400 transition-colors mb-1">
                      {r.name}
                    </h3>
                    <p className="text-xs text-sky-400 font-medium mb-3">
                      Class: {r.boatClass || 'Standard'}
                    </p>

                    <div className="space-y-1.5 text-xs text-slate-500 mb-6 bg-slate-50/60 p-3 rounded-xl border border-slate-300/80">
                      <div className="flex items-center space-x-1.5">
                        <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="truncate">{r.location}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{formatDateRange(r.startDate, r.endDate)}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Users className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>{r.fleetSize} Registered Boats/Teams</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Grid */}
                  <div className="space-y-2 pt-2 border-t border-slate-300">
                    <Link
                      href={`/rco/${r.id}`}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold transition-all shadow-sm"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>RCO Panel</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/regattas/${r.id}`}
                        className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Public View</span>
                      </Link>

                      <button
                        onClick={() => handleDelete(r.id, r.name)}
                        className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/20"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      <CreateRegattaModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
    </div>
  );
}
