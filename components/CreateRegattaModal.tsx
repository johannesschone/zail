'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { regattaService } from '@/lib/supabase/service';
import { RegattaType, BoatClassConfig, DiscardRule } from '@/lib/types';
import { 
  X, 
  Anchor, 
  Flag, 
  Layers, 
  Radio, 
  Trophy, 
  ShieldCheck, 
  Lock,
  CreditCard,
  Plus,
  Trash2,
  Users
} from 'lucide-react';

interface CreateRegattaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (regattaId: string) => void;
}

export default function CreateRegattaModal({ isOpen, onClose, onCreated }: CreateRegattaModalProps) {
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [organizerClub, setOrganizerClub] = useState(user?.club || '');
  const [format, setFormat] = useState<RegattaType>('fleet');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]);
  const [registrationOpensAt, setRegistrationOpensAt] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [fleetSize, setFleetSize] = useState<number>(18);
  const [boatsPerRace, setBoatsPerRace] = useState<number>(6);
  const [totalRacesPlanned, setTotalRacesPlanned] = useState<number>(5);
  const [allowProtests, setAllowProtests] = useState<boolean>(true);
  const [accessPin, setAccessPin] = useState<string>('');
  const [lat] = useState<number>(54.4300);
  const [lon] = useState<number>(10.1700);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [paymentInfo, setPaymentInfo] = useState<string>('');

  // Multi-Class Configuration
  const [classes, setClasses] = useState<BoatClassConfig[]>([
    {
      name: 'ILCA 7',
      entryFeeEur: 45,
      crewSize: 1,
      totalRacesPlanned: 5,
      discardRule: { enabled: true, racesForFirstDiscard: 4, racesForSecondDiscard: 8 },
    },
  ]);

  if (!isOpen) return null;

  const handleAddClass = () => {
    if (format === 'league') return;
    setClasses((prev) => [
      ...prev,
      {
        name: '',
        entryFeeEur: 45,
        crewSize: 1,
        totalRacesPlanned: 5,
        discardRule: { enabled: true, racesForFirstDiscard: 4, racesForSecondDiscard: 99999 },
      },
    ]);
  };

  const handleRemoveClass = (index: number) => {
    if (classes.length <= 1) return;
    setClasses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateClass = (index: number, updates: Partial<BoatClassConfig>) => {
    setClasses((prev) =>
      prev.map((c, i) => (i === index ? { ...c, ...updates } : c))
    );
  };

  const handleFormatChange = (newFormat: RegattaType) => {
    setFormat(newFormat);
    if (newFormat === 'league') {
      setClasses([{ name: 'J/70 (Club Pool)', entryFeeEur: 0, crewSize: 4 }]);
      setFleetSize(18);
      setBoatsPerRace(6);
      setTotalRacesPlanned(48);
    } else if (newFormat === 'yardstick') {
      setClasses([{ name: 'Yardstick Open', entryFeeEur: 35, crewSize: 2, totalRacesPlanned: 5 }]);
      setFleetSize(30);
      setBoatsPerRace(30);
      setTotalRacesPlanned(5);
    } else {
      setClasses([
        {
          name: 'ILCA 7',
          entryFeeEur: 45,
          crewSize: 1,
          totalRacesPlanned: 5,
          discardRule: { enabled: true, racesForFirstDiscard: 4, racesForSecondDiscard: 8 },
        },
      ]);
      setFleetSize(20);
      setBoatsPerRace(20);
      setTotalRacesPlanned(5);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !location || !accessPin.trim()) return;

    setIsSubmitting(true);
    try {
      const validClasses = (format === 'league' ? classes.slice(0, 1) : classes).filter((c) => c.name.trim().length > 0);
      const primaryBoatClass =
        validClasses.map((c) => c.name.trim()).join(', ') || 'One-Design';
      const firstClass = validClasses[0];
      const feeNum = firstClass?.entryFeeEur;
      const maxClassRaces = Math.max(...validClasses.map((c) => c.totalRacesPlanned || 5), 1);

      const created = await regattaService.createRegatta({
        name,
        type: format,
        boatClass: primaryBoatClass,
        classes: validClasses,
        totalRacesPlanned: format === 'league' ? undefined : maxClassRaces,
        currentRaceInfo: format === 'league'
          ? { activeRaceNumber: 1, totalRacesPlanned: 48, totalFlightsPlanned: 16, classes: validClasses }
          : undefined,
        location,
        address: address.trim() || undefined,
        organizerId: user?.id || 'guest-host',
        organizerName: user?.name || 'Guest Organizer',
        organizerClub: organizerClub.trim() || user?.club || 'Organizing Club',
        accessPin: accessPin.trim(),
        startDate,
        endDate,
        registrationOpensAt: registrationOpensAt || undefined,
        registrationDeadline: registrationDeadline || undefined,
        status: 'upcoming',
        usesTracking: false,
        allowProtests,
        scoringSystem: format === 'yardstick' ? 'yardstick' : format === 'league' ? 'league' : 'low-point',
        discardRule: firstClass?.discardRule || { racesForFirstDiscard: 4, racesForSecondDiscard: 8, enabled: true },
        entryFeeEur: feeNum !== undefined && !isNaN(feeNum) && feeNum > 0 ? feeNum : undefined,
        paymentInfo: paymentInfo.trim() || undefined,
        description,
        imageUrl: imageUrl.trim() || undefined,
        coordinates: { lat, lon, zoom: 15 },
        fleetSize: format === 'league' ? fleetSize : 50,
        boatsPerRace: format === 'league' ? boatsPerRace : 50,
      });

      onClose();
      if (onCreated) {
        onCreated(created.id);
      } else {
        window.location.href = `/regattas/${created.id}`;
      }
    } catch (err) {
      console.error('Error creating regatta:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto relative">
        
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-slate-300">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Anchor className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Create &amp; Manage New Regatta</h2>
            <p className="text-xs text-slate-500">
              You will automatically become the Administrator &amp; Race Officer for this regatta.
            </p>
          </div>
        </div>

        {/* Organizer Notice */}
        {user ? (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-sky-500/10 border border-sky-500/20 mb-6 text-xs text-sky-300">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>
                Signed in as <strong>{user.name}</strong> ({user.club})
              </span>
            </div>
            <span className="font-semibold text-sky-400">Event Admin</span>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 mb-6 text-xs text-amber-700 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              You are creating this regatta as a guest. Set a Race Officer PIN below to access Race Control later.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* FORMAT SELECTOR */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              1. Select Regatta Format *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Option 1: Fleet */}
              <button
                type="button"
                onClick={() => handleFormatChange('fleet')}
                className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                  format === 'fleet'
                    ? 'bg-sky-600/20 border-sky-500 text-slate-900 shadow-lg'
                    : 'bg-slate-50 border-slate-300 text-slate-500 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Flag className="w-4 h-4 text-sky-400" />
                  <span className="font-bold text-sm text-slate-900">Fleet Race</span>
                </div>
                <div className="text-[11px] text-slate-500 leading-snug">
                  Classic One-Design &amp; class regattas (Low-Point RRS Appendix A).
                </div>
              </button>

              {/* Option 2: Yardstick */}
              <button
                type="button"
                onClick={() => handleFormatChange('yardstick')}
                className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                  format === 'yardstick'
                    ? 'bg-indigo-600/20 border-indigo-500 text-slate-900 shadow-lg'
                    : 'bg-slate-50 border-slate-300 text-slate-500 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span className="font-bold text-sm text-slate-900">Yardstick</span>
                </div>
                <div className="text-[11px] text-slate-500 leading-snug">
                  Handicap / Yardstick scoring for mixed boat classes.
                </div>
              </button>

              {/* Option 3: League */}
              <button
                type="button"
                onClick={() => handleFormatChange('league')}
                className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                  format === 'league'
                    ? 'bg-amber-600/20 border-amber-500 text-slate-900 shadow-lg'
                    : 'bg-slate-50 border-slate-300 text-slate-500 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-sm text-slate-900">Sailing League</span>
                </div>
                <div className="text-[11px] text-slate-500 leading-snug">
                  Boat pool (e.g. J/70) with flight rotation matrix (default 16 flights).
                </div>
              </button>

            </div>
          </div>

          {/* BASIC DETAILS */}
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                2. Regatta Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kiel Week 2026 - ILCA 7 & 49er Euro Cup"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Organizing Club *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kieler Yacht-Club e.V. (KYC)"
                value={organizerClub}
                onChange={(e) => setOrganizerClub(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Venue / Location */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Venue / Sailing Area *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kiel-Schilksee, Baltic Sea"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Street Address (for navigation link)
              </label>
              <input
                type="text"
                placeholder="Street, Postal Code, City"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Registration Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Registration Opens
                </label>
                <input
                  type="date"
                  value={registrationOpensAt}
                  onChange={(e) => setRegistrationOpensAt(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Registration Deadline
                </label>
                <input
                  type="date"
                  value={registrationDeadline}
                  onChange={(e) => setRegistrationDeadline(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Race configuration & Access PIN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {format === 'league' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      Number of Clubs
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={36}
                      value={fleetSize}
                      onChange={(e) => setFleetSize(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      Boats per Flight
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={boatsPerRace}
                      onChange={(e) => setBoatsPerRace(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                </>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Race Officer PIN *
                </label>
                <input
                  type="password"
                  required
                  value={accessPin}
                  onChange={(e) => setAccessPin(e.target.value)}
                  placeholder="Enter Race Officer PIN"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>
            </div>

            {/* Class Configuration */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-300 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div className="flex items-center space-x-2">
                  <Flag className="w-4 h-4 text-sky-600" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    {format === 'league' ? 'Boat Class (Single Class)' : `Boat Classes (${classes.length})`}
                  </h4>
                </div>
                {format !== 'league' && (
                  <button
                    type="button"
                    onClick={handleAddClass}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Class</span>
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {(format === 'league' ? classes.slice(0, 1) : classes).map((cls, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800">
                        Class {idx + 1}: {cls.name || 'New Class'}
                      </span>
                      {classes.length > 1 && format !== 'league' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveClass(idx)}
                          className="p-1 rounded text-slate-400 hover:text-red-600 transition-colors"
                          title="Remove class"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Boat Class Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 49er, ILCA 7, J/70..."
                          value={cls.name}
                          onChange={(e) => handleUpdateClass(idx, { name: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Crew Size (incl. helm) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={cls.crewSize ?? 1}
                          onChange={(e) => handleUpdateClass(idx, { crewSize: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>

                    <div className={`grid grid-cols-1 ${format !== 'league' ? 'sm:grid-cols-4' : 'sm:grid-cols-1'} gap-3`}>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Entry Fee (€)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cls.entryFeeEur ?? 45}
                          onChange={(e) => handleUpdateClass(idx, { entryFeeEur: Number(e.target.value) })}
                          className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      {format !== 'league' && (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Planned Races
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={cls.totalRacesPlanned ?? 5}
                              onChange={(e) => handleUpdateClass(idx, { totalRacesPlanned: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              1st Discard at Race
                            </label>
                            <input
                              type="number"
                              min={1}
                              placeholder="Optional"
                              value={cls.discardRule?.racesForFirstDiscard && cls.discardRule.racesForFirstDiscard < 9999 ? cls.discardRule.racesForFirstDiscard : ''}
                              onChange={(e) => {
                                const val = e.target.value.trim();
                                const num = parseInt(val, 10);
                                handleUpdateClass(idx, {
                                  discardRule: {
                                    enabled: true,
                                    racesForFirstDiscard: !val || isNaN(num) || num <= 0 ? 99999 : num,
                                    racesForSecondDiscard: cls.discardRule?.racesForSecondDiscard ?? 99999
                                  }
                                });
                              }}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1" title="Leave empty for no 2nd discard">
                              2nd Discard at Race
                            </label>
                            <input
                              type="number"
                              min={1}
                              placeholder="Optional"
                              value={cls.discardRule?.racesForSecondDiscard && cls.discardRule.racesForSecondDiscard < 9999 ? cls.discardRule.racesForSecondDiscard : ''}
                              onChange={(e) => {
                                const val = e.target.value.trim();
                                const num = parseInt(val, 10);
                                handleUpdateClass(idx, {
                                  discardRule: {
                                    enabled: true,
                                    racesForFirstDiscard: cls.discardRule?.racesForFirstDiscard ?? 4,
                                    racesForSecondDiscard: !val || isNaN(num) || num <= 0 ? 99999 : num
                                  }
                                });
                              }}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {format === 'league' && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                In Sailing League mode, 16 flights are planned by default (adjustable in the Flight Matrix tab) and all flights count without discards.
              </div>
            )}

            {/* Payment Details */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-300 space-y-3">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-4 h-4 text-emerald-500" />
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Payment Details &amp; Bank Information
                </label>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Payment instructions (IBAN, bank details, reference) — shown during registration
                </label>
                <textarea
                  rows={2}
                  placeholder="Enter bank details and payment reference..."
                  value={paymentInfo}
                  onChange={(e) => setPaymentInfo(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Competitor Protests Toggle */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-300 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-sky-500" />
                <div>
                  <div className="text-sm font-bold text-slate-900">Allow Online Protests</div>
                  <div className="text-xs text-slate-500">Competitors can submit protests from the public regatta page</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={allowProtests}
                onChange={(e) => setAllowProtests(e.target.checked)}
                className="w-5 h-5 rounded border-slate-300 bg-white text-sky-600 focus:ring-sky-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Description &amp; Notice of Race Details
              </label>
              <textarea
                rows={2}
                placeholder="Brief information about the regatta, schedule, or special notices..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Background Image URL */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Hero Banner Image URL (optional)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-300">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-slate-900 shadow-lg shadow-sky-600/30 transition-all flex items-center space-x-2"
            >
              <Anchor className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating...' : 'Create & Manage Regatta'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
