'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, CheckCircle, UserPlus, Flag, Users, Phone, Mail, MessageSquare, Lock } from 'lucide-react';
import { BoatClassConfig } from '@/lib/types';
import { regattaService } from '@/lib/supabase/service';
import { getRandomBoatColor } from '@/lib/utils';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  regattaId: string;
  regattaName: string;
  boatClass?: string;
  classes?: BoatClassConfig[];
  onSuccess: () => void;
  registrationDeadline?: string;
  entryFeeEur?: number;
  paymentInfo?: string;
  regattaType?: string;
  allowProtests?: boolean;
}

export default function RegistrationModal({
  isOpen,
  onClose,
  regattaId,
  regattaName,
  boatClass: initialBoatClass,
  classes,
  onSuccess,
  registrationDeadline,
  entryFeeEur,
  paymentInfo,
  regattaType = 'fleet',
  allowProtests = true,
}: RegistrationModalProps) {
  const [skipperName, setSkipperName] = useState('');
  const [club, setClub] = useState('');
  const [clubShort, setClubShort] = useState('');
  const [sailNumber, setSailNumber] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    if (classes && classes.length > 0) return classes[0].name;
    return initialBoatClass || 'ILCA 7';
  });
  const [yardstick, setYardstick] = useState(100);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [competitorPin, setCompetitorPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  
  const selectedConfig = classes?.find((c) => c.name === selectedClass);
  const classCrewSize = selectedConfig?.crewSize ?? (selectedClass.toLowerCase().includes('ilca') ? 1 : 2);
  const isSingleHanded = classCrewSize === 1;
  const neededCrewCount = Math.max(0, classCrewSize - 1);

  const [crewMembers, setCrewMembers] = useState<string[]>(() => {
    return Array(neededCrewCount).fill('');
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    setCrewMembers((prev) => {
      const next = [...prev];
      while (next.length < neededCrewCount) next.push('');
      return next.slice(0, neededCrewCount);
    });
  }, [neededCrewCount]);

  const isDeadlinePassed = registrationDeadline && new Date(registrationDeadline) < new Date();
  const isYardstick = regattaType === 'yardstick';
  const isLeague = regattaType === 'league';

  if (!isOpen) return null;

  const handleAddCrew = () => {
    if (crewMembers.length < 5) {
      setCrewMembers([...crewMembers, '']);
    }
  };

  const handleRemoveCrew = (index: number) => {
    setCrewMembers(crewMembers.filter((_, i) => i !== index));
  };

  const handleCrewChange = (index: number, val: string) => {
    const updated = [...crewMembers];
    updated[index] = val;
    setCrewMembers(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skipperName || !club || !contactEmail || !contactPhone) return;
    if (allowProtests !== false && !/^\d{4}$/.test(competitorPin.trim())) {
      setPinError('Please set a 4-digit numeric PIN for protests.');
      return;
    }

    setIsSubmitting(true);
    try {
      const validCrew = crewMembers.map((c) => c.trim()).filter(Boolean);
      const effectiveBoatClass = selectedClass || (initialBoatClass || 'Einheitsklasse');

      await regattaService.addRegistration(regattaId, {
        teamName: skipperName.trim(),
        skipperName: skipperName.trim(),
        club,
        clubShort: clubShort.toUpperCase() || club.substring(0, 4).toUpperCase(),
        sailNumber: !isLeague ? (sailNumber || `GER-${Math.floor(Math.random() * 900 + 100)}`) : undefined,
        boatClass: effectiveBoatClass,
        yardstick: isYardstick ? yardstick : undefined,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        emergencyContactName: emergencyContactName.trim() || undefined,
        emergencyContactPhone: emergencyContactPhone.trim() || undefined,
        contactInfo: contactInfo.trim() || undefined,
        competitorPin: allowProtests !== false ? competitorPin.trim() : undefined,
        crewMembers: validCrew,
        colorHex: getRandomBoatColor(),
      });

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onSuccess();
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Registration failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-sky-50/60">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-sky-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Meldung zur Regatta</h2>
              <p className="text-xs text-slate-500 truncate max-w-sm">{regattaName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {showSuccess ? (
          <div className="p-12 text-center flex flex-col items-center justify-center space-y-4">
            <CheckCircle className="w-16 h-16 text-emerald-500 animate-bounce" />
            <h3 className="text-2xl font-bold text-slate-900">Registration Confirmed!</h3>
            <p className="text-slate-500 text-sm">
              Skipper <span className="text-sky-600 font-semibold">{skipperName}</span> ist jetzt erfolgreich registriert.
            </p>
          </div>
        ) : isDeadlinePassed ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <Flag className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Registration Closed</h3>
            <p className="text-slate-600 text-sm max-w-xs">
              Online registration for this regatta is closed. Please contact the race office for late entries.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-6 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
            
            {/* Entry Fee & Payment Info Display */}
            {(entryFeeEur !== undefined || paymentInfo) && (
              <div className="space-y-2">
                {entryFeeEur !== undefined && (
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-sm text-slate-700 font-semibold">Entry Fee</span>
                    <span className="text-lg font-bold text-sky-600">€{entryFeeEur.toFixed(2)}</span>
                  </div>
                )}
                {paymentInfo && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                    <span className="text-xs font-bold text-slate-700">Bank- &amp; Zahlungsdaten</span>
                    <p className="text-xs text-slate-600 whitespace-pre-wrap">{paymentInfo}</p>
                  </div>
                )}
              </div>
            )}
            
            {/* Skipper & Club */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Skipper / Steuermann *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Vorname Nachname"
                  value={skipperName}
                  onChange={(e) => setSkipperName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Club &amp; Short Code *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Vereinsname"
                    value={club}
                    onChange={(e) => setClub(e.target.value)}
                    className="col-span-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                  <input
                    type="text"
                    placeholder="NRV"
                    maxLength={5}
                    value={clubShort}
                    onChange={(e) => setClubShort(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-2 py-2 text-sm text-slate-900 uppercase text-center font-bold placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Sail Number & Boat Class */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {!isLeague && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Segelnummer
                  </label>
                  <input
                    type="text"
                    placeholder="z.B. GER-219100"
                    value={sailNumber}
                    onChange={(e) => setSailNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>
              )}

              <div className={isLeague ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>Bootsklasse</span>
                  {classes && classes.length > 1 ? (
                    <span className="text-[10px] text-sky-600 font-semibold">
                      Select Class
                    </span>
                  ) : !isYardstick ? (
                    <span className="flex items-center space-x-1 text-[10px] text-slate-500 lowercase font-medium">
                      <Lock className="w-3 h-3 text-slate-400" />
                      <span>festgelegt</span>
                    </span>
                  ) : null}
                </label>

                {classes && classes.length > 1 ? (
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-sky-500 transition-all"
                  >
                    {classes.map((c, idx) => (
                      <option key={idx} value={c.name}>
                        {c.name} {c.entryFeeEur ? `(${c.entryFeeEur} €)` : ''} {c.crewSize ? `• ${c.crewSize === 1 ? 'Einhand' : `${c.crewSize} Personen`}` : ''}
                      </option>
                    ))}
                  </select>
                ) : isYardstick ? (
                  <input
                    type="text"
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    placeholder="z.B. Folkeboot, Melges 24"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                ) : (
                  <div className="flex items-center justify-between bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-800">
                    <span>{selectedClass || initialBoatClass || 'Einheitsklasse'}</span>
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                )}
              </div>
            </div>

            {/* Yardstick Rating (ONLY for yardstick format) */}
            {isYardstick && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Yardstick-Zahl (DSV)
                </label>
                <input
                  type="number"
                  min="50"
                  max="200"
                  value={yardstick}
                  onChange={(e) => setYardstick(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500 transition-all"
                />
                <p className="text-[10px] text-slate-500 mt-1">Default: 100 (used for corrected times)</p>
              </div>
            )}

            {/* Mandatory Contact Details */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-sky-500" />
                <span>Kontakt- &amp; Erreichbarkeitsdaten *</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center space-x-1">
                    <Mail className="w-3 h-3 text-slate-400" />
                    <span>E-Mail-Adresse *</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="skipper@example.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center space-x-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>Telefon / Mobilnummer *</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+49 170 1234567"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center space-x-1">
                    <span>Notfallkontakt Name</span>
                  </label>
                  <input
                    type="text"
                    placeholder="z.B. Maria Schmidt (Partner/Eltern)"
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center space-x-1">
                    <span>Notfallkontakt Telefon</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="+49 171 9876543"
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center space-x-1">
                  <MessageSquare className="w-3 h-3 text-slate-400" />
                  <span>Additional Contact or Emergency Info (optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Onshore emergency contact..."
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                />
              </div>

              {allowProtests !== false && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                  <label className="block text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>4-Digit Protest PIN (for online protests) *</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    placeholder="z.B. 4829"
                    value={competitorPin}
                    onChange={(e) => {
                      setCompetitorPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setPinError(null);
                    }}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3.5 py-2 text-sm font-mono tracking-widest text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-all"
                  />
                  {pinError ? (
                    <p className="text-[11px] font-bold text-red-600">{pinError}</p>
                  ) : (
                    <p className="text-[10px] text-slate-500">
                      Choose a 4-digit numeric PIN. You will need it to verify your identity if you submit a protest (the RCO can view it if needed).
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Crew Members */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-500" />
                  <span>Crew-Mitglieder ({isSingleHanded ? '0' : neededCrewCount})</span>
                </label>
                {!isSingleHanded && (
                  <span className="text-[11px] text-slate-500 font-medium">
                    Set for {selectedClass}: {classCrewSize} total crew members
                  </span>
                )}
              </div>

              {isSingleHanded ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center space-x-2">
                  <Users className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Einhand-Klasse ({selectedClass}): Nur Steuermann, keine weiteren Crewmitglieder erforderlich.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {crewMembers.map((crew, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-500 w-16">
                        Crew {idx + 1}:
                      </span>
                      <input
                        type="text"
                        placeholder={`Full Name Crew ${idx + 1}`}
                        value={crew}
                        onChange={(e) => handleCrewChange(idx, e.target.value)}
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-all"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-slate-900 shadow-lg shadow-sky-600/20 transition-all disabled:opacity-50"
              >
                {isSubmitting ? 'Wird registriert...' : 'Verbindlich melden'}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
