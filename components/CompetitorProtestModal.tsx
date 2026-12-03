'use client';

import React, { useState } from 'react';
import { Registration, LeagueFlight } from '@/lib/types';
import { X, Scale, AlertCircle, CheckCircle, Send, BookOpen } from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';

const RULE_SUGGESTIONS = [
  'Rule 10 – Starboard tack right of way',
  'Rule 11 – Windward boat keeps clear',
  'Rule 12 – Boat astern keeps clear',
  'Rule 13 – While tacking',
  'Rule 14 – Avoiding contact',
  'Rule 15 – Acquiring right of way',
  'Rule 16.1 – Changing course',
  'Rule 17 – On the same tack; proper course',
  'Rule 18.2 – Mark-room obligation',
  'Rule 18.3 – Tacking in the zone',
  'Rule 19 – Room to pass an obstruction',
  'Rule 20 – Room to tack at an obstruction',
  'Rule 31 – Touching a mark',
  'Rule 42 – Propulsion (pumping / rocking)',
  'Rule 44 – Penalties at the time of an incident',
  'SI (Sailing Instructions) violation',
];

interface CompetitorProtestModalProps {
  isOpen: boolean;
  onClose: () => void;
  regattaId: string;
  regattaName: string;
  registrations: Registration[];
  flights: LeagueFlight[];
  isLeague?: boolean;
  onSuccess: () => void;
}

export default function CompetitorProtestModal({
  isOpen,
  onClose,
  regattaId,
  regattaName,
  registrations,
  flights,
  isLeague = false,
  onSuccess,
}: CompetitorProtestModalProps) {
  const [initiatorId, setInitiatorId] = useState(registrations[0]?.id || '');
  const [protestedId, setProtestedId] = useState('');
  const [raceNumber, setRaceNumber] = useState<number>(1);
  const [ruleViolated, setRuleViolated] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [incidentTime, setIncidentTime] = useState('');
  const [description, setDescription] = useState('');
  const [witnesses, setWitnesses] = useState('');
  const [competitorPin, setCompetitorPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  if (!isOpen) return null;

  const initiator = registrations.find(r => r.id === initiatorId) || registrations[0];
  const protested = registrations.find(r => r.id === protestedId);

  const filteredSuggestions = RULE_SUGGESTIONS.filter(r =>
    r.toLowerCase().includes(ruleViolated.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !incidentTime || !ruleViolated) return;

    if (initiator?.competitorPin && competitorPin.trim() !== initiator.competitorPin) {
      setPinError('Incorrect 4-digit protest PIN. If forgotten, please ask the Race Office (RCO).');
      return;
    }

    setIsSubmitting(true);
    try {
      await regattaService.addProtest(regattaId, {
        raceNumber,
        initiatorTeamId: initiator?.id || 'initiator-team',
        initiatorTeamName: initiator?.teamName || 'Protesting Team',
        initiatorSailNo: isLeague ? 'TEAM' : (initiator?.sailNumber || 'GER'),
        protestedTeamId: protested?.id,
        protestedTeamName: protested?.teamName,
        protestedSailNo: isLeague ? undefined : protested?.sailNumber,
        ruleViolated,
        incidentTime,
        description,
        witnesses,
        status: 'pending',
      });

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Failed to submit protest:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">File a Protest (World Sailing RRS)</h3>
              <p className="text-[11px] text-slate-500 truncate max-w-xs">{regattaName}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {showSuccess ? (
          <div className="p-10 text-center flex flex-col items-center justify-center space-y-3">
            <CheckCircle className="w-14 h-14 text-emerald-500 animate-bounce" />
            <h4 className="text-xl font-bold text-slate-900">Protest Submitted!</h4>
            <p className="text-xs text-slate-500 max-w-sm">
              Your protest has been forwarded to the Jury and Race Committee. The hearing time will be posted on the Official Notice Board.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
            
            {/* Boats involved */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  1. Your Boat (Protestor) *
                </label>
                <select
                  value={initiatorId}
                  onChange={(e) => {
                    setInitiatorId(e.target.value);
                    setPinError(null);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-200"
                >
                  {registrations.map(r => (
                    <option key={r.id} value={r.id}>
                      {!isLeague && r.sailNumber ? `${r.sailNumber} – ` : ''}{r.teamName || r.skipperName} ({r.clubShort})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  2. Protested Boat *
                </label>
                <select
                  value={protestedId}
                  onChange={(e) => setProtestedId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-200"
                >
                  <option value="">-- Select boat --</option>
                  {registrations.filter(r => r.id !== initiatorId).map(r => (
                    <option key={r.id} value={r.id}>
                      {!isLeague && r.sailNumber ? `${r.sailNumber} – ` : ''}{r.teamName || r.skipperName} ({r.clubShort})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Competitor PIN Verification */}
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
              <label className="block font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Verifizierung: Dein 4-stelliger Protest-PIN ({initiator?.sailNumber || initiator?.teamName || 'Dein Boot'}) *
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required={Boolean(initiator?.competitorPin)}
                placeholder="4-stelligen PIN eingeben"
                value={competitorPin}
                onChange={(e) => {
                  setCompetitorPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError(null);
                }}
                className="w-full bg-white border border-amber-300 rounded-xl px-3.5 py-2 text-sm font-mono tracking-widest text-slate-900 focus:outline-none focus:border-red-500"
              />
              {pinError ? (
                <p className="text-[11px] font-bold text-red-600">{pinError}</p>
              ) : (
                <p className="text-[10px] text-slate-500">
                  Diesen PIN hast du bei der Meldung festgelegt. Falls vergessen, kann ihn der RCO im Check-In einsehen.
                </p>
              )}
            </div>

            {/* Race and Rule */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Race # *
                </label>
                <select
                  value={raceNumber}
                  onChange={(e) => setRaceNumber(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                >
                  {flights.map(f => (
                    <option key={f.id} value={f.raceNumber}>
                      Race {f.raceNumber}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rule Violated – FREE TEXT with suggestions */}
              <div className="sm:col-span-2 relative">
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                  <BookOpen className="w-3 h-3 text-red-500" />
                  <span>Rule Violated *</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rule 10, Rule 18.2(b), SI 14.1..."
                  value={ruleViolated}
                  onChange={(e) => { setRuleViolated(e.target.value); setShowSuggestions(true); }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-200"
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-44 overflow-y-auto">
                    {filteredSuggestions.map(suggestion => (
                      <button
                        key={suggestion}
                        type="button"
                        onMouseDown={() => { setRuleViolated(suggestion); setShowSuggestions(false); }}
                        className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors border-b border-slate-100 last:border-0"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-[10px] text-slate-500 mt-1">Type freely — common rules appear as suggestions</p>
              </div>
            </div>

            {/* Incident Time & Location */}
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Location & Time of Incident *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 14:15 near windward mark 1, second upwind leg"
                value={incidentTime}
                onChange={(e) => setIncidentTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Incident Description *
              </label>
              <textarea
                rows={3}
                required
                placeholder="Describe the situation: wind direction, courses of both boats, distance, overlap status, your hail of 'PROTEST' and display of red flag..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500 resize-none"
              />
            </div>

            {/* Witnesses */}
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Witnesses (sail numbers / boats)
              </label>
              <input
                type="text"
                placeholder="e.g. GER 218940, Safety Boat 2"
                value={witnesses}
                onChange={(e) => setWitnesses(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Notice Alert */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-start space-x-2 text-[11px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Under RRS Rule 61.1, you must have hailed <strong>&quot;PROTEST&quot;</strong> and displayed a <strong>red flag</strong> at the time of the incident.
              </span>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !ruleViolated}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-slate-900 shadow-lg shadow-red-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Protest'}</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
