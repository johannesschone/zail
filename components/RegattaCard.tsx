'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Calendar, Users, Radio, ArrowRight, ShieldCheck, Flag, Layers, Trophy } from 'lucide-react';
import { Regatta } from '@/lib/types';
import { formatDateRange, getEffectiveRegattaStatus } from '@/lib/utils';
import { useAuth } from '@/lib/auth/auth-context';

interface RegattaCardProps {
  regatta: Regatta;
  registrationCount?: number;
}

export default function RegattaCard({ regatta, registrationCount }: RegattaCardProps) {
  const { canManageRegatta } = useAuth();
  const isOwner = canManageRegatta(regatta);

  const effectiveStatus = getEffectiveRegattaStatus(regatta);
  const isLive = effectiveStatus === 'live';
  const isLeague = regatta.type === 'league';
  const isYardstick = regatta.type === 'yardstick';

  return (
    <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xl hover:border-slate-300 transition-all flex flex-col justify-between group">
      <div>
        {/* Badges Row */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {isLeague ? (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                <Trophy className="w-3.5 h-3.5" />
                <span>Sailing League</span>
              </span>
            ) : isYardstick ? (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                <Layers className="w-3.5 h-3.5" />
                <span>Yardstick</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">
                <Flag className="w-3.5 h-3.5" />
                <span>Fleet Race</span>
              </span>
            )}

            {regatta.boatClass && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-300">
                {regatta.boatClass}
              </span>
            )}
          </div>

          <div>
            {effectiveStatus === 'live' && (
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold bg-red-500/20 text-red-500 border border-red-500/40 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>LIVE</span>
              </span>
            )}
            {effectiveStatus === 'upcoming' && (
              <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/30">
                Upcoming
              </span>
            )}
            {effectiveStatus === 'completed' && (
              <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-300">
                Completed
              </span>
            )}
          </div>
        </div>

        {/* Title & Description */}
        <Link href={`/regattas/${regatta.id}`}>
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-sky-400 transition-colors mb-2 leading-tight">
            {regatta.name}
          </h3>
        </Link>
        <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mb-4 leading-relaxed">
          {regatta.description || 'Exciting sailing races with official timing and scoring.'}
        </p>

        {/* Meta Info */}
        <div className="space-y-2 text-xs text-slate-600 mb-6 bg-slate-50/50 p-3 rounded-xl border border-slate-300/80">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="truncate">{regatta.location}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{formatDateRange(regatta.startDate, regatta.endDate)}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-purple-400 shrink-0" />
            <span>
              {isLeague 
                ? `${registrationCount !== undefined ? registrationCount : regatta.fleetSize} clubs • ${regatta.boatsPerRace} boats/flight`
                : `${registrationCount !== undefined ? registrationCount : regatta.fleetSize} registered boats`}
            </span>
          </div>
          {regatta.organizerClub && (
            <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-300/60 truncate">
              Organizer: {regatta.organizerClub}
            </div>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="space-y-2 pt-2 border-t border-slate-300">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/regattas/${regatta.id}?tab=results`}
            className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <span>Results &amp; Info</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            href={`/regattas/${regatta.id}?tab=entries`}
            className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold transition-colors"
          >
            <span>Entries</span>
          </Link>
        </div>

        {/* If user is owner / admin of this event, show RCO shortcut */}
        {isOwner && (
          <Link
            href={`/rco/${regatta.id}`}
            className="w-full flex items-center justify-center space-x-1.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 text-[11px] font-bold transition-all"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Race Officer: Open RCO Panel</span>
          </Link>
        )}
      </div>
    </div>
  );
}
