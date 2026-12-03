'use client';

import React, { useState, useEffect } from 'react';
import { ProtestEntry, PenaltyStatus, LeagueFlight, Registration } from '@/lib/types';
import { 
  ShieldAlert, 
  Scale, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Calendar,
  Send,
  Plus,
  X
} from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';

interface ProtestHearingDeskProps {
  regattaId: string;
  flights: LeagueFlight[];
  registrations?: Registration[];
  isLeague?: boolean;
  onDataUpdated: () => void;
}

export default function ProtestHearingDesk({
  regattaId,
  flights,
  registrations = [],
  isLeague = false,
  onDataUpdated,
}: ProtestHearingDeskProps) {
  const [protests, setProtests] = useState<ProtestEntry[]>([]);
  const [selectedProtest, setSelectedProtest] = useState<ProtestEntry | null>(null);

  // New Jury protest modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [initiatorType, setInitiatorType] = useState<'Jury / Schiedsgericht' | 'Wettfahrtleitung (RC)'>('Jury / Schiedsgericht');
  const [jurySelectedFlightId, setJurySelectedFlightId] = useState(flights[0]?.id || '');
  const [juryProtestedTeamId, setJuryProtestedTeamId] = useState(registrations[0]?.id || '');
  const [juryRuleViolated, setJuryRuleViolated] = useState('Regel 42 (Unerlaubter Vortrieb)');
  const [juryIncidentTime, setJuryIncidentTime] = useState('An Tonne 1 (Luv)');
  const [juryDescription, setJuryDescription] = useState('');
  const [juryWitnesses, setJuryWitnesses] = useState('Jury-Boot 1');
  const [isSubmittingJuryProtest, setIsSubmittingJuryProtest] = useState(false);

  // Decision editing state
  const [hearingTime, setHearingTime] = useState('');
  const [hearingLocation, setHearingLocation] = useState('Jury Room / Race Office');
  const [decisionText, setDecisionText] = useState('');
  const [verdictStatus, setVerdictStatus] = useState<'decided' | 'dismissed'>('decided');
  const [penaltyToApply, setPenaltyToApply] = useState<PenaltyStatus>('DSQ');
  const [isPublishing, setIsPublishing] = useState(false);

  const loadProtests = async () => {
    const list = await regattaService.getProtests(regattaId);
    setProtests(list);
    if (!selectedProtest && list.length > 0) {
      setSelectedProtest(list[0]);
    }
  };

  useEffect(() => {
    loadProtests();
  }, [regattaId]);

  useEffect(() => {
    if (selectedProtest) {
      setHearingTime(selectedProtest.hearingTime || '17:00 Uhr');
      setHearingLocation(selectedProtest.hearingLocation || 'Jury Room / Race Office');
      setDecisionText(selectedProtest.decision || '');
      setPenaltyToApply(selectedProtest.penaltyAwarded || 'DSQ');
    }
  }, [selectedProtest]);

  const handleSaveSchedule = async () => {
    if (!selectedProtest) return;
    await regattaService.updateProtest(selectedProtest.id, {
      status: 'scheduled',
      hearingTime,
      hearingLocation,
    });
    await loadProtests();
    onDataUpdated();
    alert('Verhandlungstermin erfolgreich festgesetzt und im Schiedsgericht-Aushang aktualisiert.');
  };

  const handleSaveDecision = async () => {
    if (!selectedProtest) return;
    setIsPublishing(true);
    try {
      await regattaService.updateProtest(selectedProtest.id, {
        status: verdictStatus,
        decision: decisionText || (verdictStatus === 'decided' ? `Protest upheld: ${penaltyToApply} for ${selectedProtest.protestedTeamName || selectedProtest.protestedSailNo}` : 'Protest dismissed.'),
        penaltyAwarded: verdictStatus === 'decided' ? penaltyToApply : undefined,
      });

      // Also publish to Digital Notice Board
      await regattaService.addDocument(regattaId, {
        title: `Jury-Urteil Protest #${selectedProtest.raceNumber} (${selectedProtest.initiatorSailNo} vs ${selectedProtest.protestedSailNo || 'Gegner'})`,
        category: 'Jury Dec',
        fileUrl: '#',
        fileType: 'PDF',
        fileSizeKb: 88,
      });

      await loadProtests();
      onDataUpdated();
    } catch (err) {
      console.error('Failed to publish verdict:', err);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSubmitJuryProtest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!juryProtestedTeamId) return;

    const protestedReg = registrations.find(r => r.id === juryProtestedTeamId);
    const chosenFlight = flights.find(f => f.id === jurySelectedFlightId) || flights[0];

    setIsSubmittingJuryProtest(true);
    try {
      const created = await regattaService.addProtest(regattaId, {
        raceNumber: chosenFlight?.raceNumber || 1,
        flightId: chosenFlight?.id,
        flightNumber: chosenFlight?.flightNumber,
        initiatorTeamId: 'jury-rc',
        initiatorTeamName: initiatorType,
        initiatorSailNo: 'JURY',
        protestedTeamId: protestedReg?.id,
        protestedTeamName: protestedReg?.teamName || protestedReg?.skipperName || 'Segler',
        protestedSailNo: isLeague ? undefined : protestedReg?.sailNumber,
        ruleViolated: juryRuleViolated.trim() || 'Rule 42 / RRS Breach',
        incidentTime: juryIncidentTime.trim() || 'Auf der Bahn',
        description: juryDescription.trim() || 'Rule breach observed on the water by the Jury.',
        witnesses: juryWitnesses.trim() || 'Jury Boot',
        status: 'pending',
      });

      await loadProtests();
      setSelectedProtest(created);
      setIsCreateModalOpen(false);
      setJuryDescription('');
      onDataUpdated();
    } catch (err) {
      console.error('Failed to submit jury protest:', err);
    } finally {
      setIsSubmittingJuryProtest(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      
      {/* Header */}
      <div className="bg-white border border-slate-300 rounded-3xl p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Schiedsgericht & Protestverhandlungen (Jury Desk)</h2>
            <p className="text-xs text-slate-500">
              Review protests, schedule hearings, and apply disqualifications directly to scoring.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              if (flights.length > 0 && !jurySelectedFlightId) {
                setJurySelectedFlightId(flights[0].id);
              }
              if (registrations.length > 0 && !juryProtestedTeamId) {
                setJuryProtestedTeamId(registrations[0].id);
              }
              setIsCreateModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md shadow-red-600/20 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Protest gegen Segler einleiten</span>
          </button>

          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
            {protests.length} cases filed
          </span>
        </div>
      </div>

      {protests.length === 0 ? (
        <div className="bg-white/50 border border-slate-300 rounded-3xl p-12 text-center text-slate-500 space-y-3">
          <Scale className="w-12 h-12 mx-auto text-slate-600 mb-2" />
          <h3 className="text-base font-bold text-slate-900">No Protests Pending</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When sailors submit a protest online or at the race office, or when the Jury opens a protest, it will appear here for a hearing.
          </p>
          <button
            type="button"
            onClick={() => {
              if (flights.length > 0 && !jurySelectedFlightId) {
                setJurySelectedFlightId(flights[0].id);
              }
              if (registrations.length > 0 && !juryProtestedTeamId) {
                setJuryProtestedTeamId(registrations[0].id);
              }
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition-all mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Jury-Protest gegen Boot/Segler anlegen</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left: Protest List */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pending Cases ({protests.length})
            </div>

            {protests.map((p) => {
              const isSelected = selectedProtest?.id === p.id;
              const isDecided = p.status === 'decided';
              const isDismissed = p.status === 'dismissed';

              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedProtest(p)}
                  className={`w-full p-4 rounded-2xl border text-left transition-all relative ${
                    isSelected
                      ? 'bg-slate-100 border-red-500/80 shadow-lg'
                      : 'bg-white border-slate-300 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-red-400">
                      Race {p.raceNumber}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      isDecided
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : isDismissed
                        ? 'bg-slate-100 text-slate-500 border-slate-300'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {isDecided ? 'Decided (DSQ)' : isDismissed ? 'Dismissed' : 'Pending'}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 mb-1">
                    {p.initiatorSailNo} vs {p.protestedSailNo || 'Gegner'}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{p.ruleViolated}</p>
                </button>
              );
            })}
          </div>

          {/* Right: Case Details & Jury Decision Panel */}
          {selectedProtest && (
            <div className="lg:col-span-2 bg-white border border-slate-300 rounded-3xl p-6 shadow-2xl space-y-6">
              
              {/* Case Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-300">
                <div>
                  <span className="text-xs font-bold text-red-400">Fallakte: Race {selectedProtest.raceNumber}</span>
                  <h3 className="text-lg font-black text-slate-900">
                    {selectedProtest.initiatorTeamName} ({selectedProtest.initiatorSailNo}) vs{' '}
                    {selectedProtest.protestedTeamName || selectedProtest.protestedSailNo || 'Unbekannt'}
                  </h3>
                </div>

                <span className="text-xs text-slate-500">
                  Eingereicht: {new Date(selectedProtest.submittedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr
                </span>
              </div>

              {/* Case Facts */}
              <div className="bg-slate-50/70 border border-slate-300/80 rounded-2xl p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500 font-semibold block">Alleged Rule Breach:</span>
                    <span className="text-slate-900 font-bold">{selectedProtest.ruleViolated}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block">Ort & Zeitpunkt des Vorfalls:</span>
                    <span className="text-slate-900">{selectedProtest.incidentTime}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 font-semibold block mb-1">Sachverhalt / Vorfallsschilderung:</span>
                  <p className="text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-300">
                    {selectedProtest.description}
                  </p>
                </div>

                {selectedProtest.witnesses && (
                  <div>
                    <span className="text-slate-500 font-semibold">Zeugen: </span>
                    <span className="text-slate-600">{selectedProtest.witnesses}</span>
                  </div>
                )}
              </div>

              {/* Hearing Schedule */}
              <div className="space-y-3 pt-2">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  1. Verhandlung ansetzen
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Hearing Time</label>
                    <input
                      type="text"
                      value={hearingTime}
                      onChange={(e) => setHearingTime(e.target.value)}
                      placeholder="z.B. 16:30 Uhr"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Ort / Raum</label>
                    <input
                      type="text"
                      value={hearingLocation}
                      onChange={(e) => setHearingLocation(e.target.value)}
                      placeholder="z.B. Jury-Raum 2"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSaveSchedule}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Post Hearing Schedule
                </button>
              </div>

              {/* Jury Verdict & Penalty Action */}
              <div className="space-y-4 pt-4 border-t border-slate-300">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  2. Urteil sprechen & Strafe in Wertung buchen
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setVerdictStatus('decided')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                      verdictStatus === 'decided'
                        ? 'bg-red-500/20 text-red-400 border-red-500/50'
                        : 'bg-slate-50 text-slate-500 border-slate-300'
                    }`}
                  >
                    Protest stattgegeben (Strafe anwenden)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerdictStatus('dismissed')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                      verdictStatus === 'dismissed'
                        ? 'bg-slate-100 text-slate-900 border-slate-600'
                        : 'bg-slate-50 text-slate-500 border-slate-300'
                    }`}
                  >
                    Protest abgewiesen
                  </button>
                </div>

                {verdictStatus === 'decided' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Penalty for Protestee:</label>
                      <select
                        value={penaltyToApply}
                        onChange={(e) => setPenaltyToApply(e.target.value as PenaltyStatus)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500 font-bold"
                      >
                        <option value="DSQ">DSQ (Disqualifikation - Max Punkte)</option>
                        <option value="DNE">DNE (Nicht-streichbare Disqualifikation)</option>
                        <option value="RDG">RDG (Wiedergutmachung / Average Points)</option>
                        <option value="STP">STP (Punkte-Strafe)</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Decision / Reasoning:</label>
                  <textarea
                    rows={2}
                    value={decisionText}
                    onChange={(e) => setDecisionText(e.target.value)}
                    placeholder="e.g. Rule 10 breached. Protest upheld. DSQ applied in Race 2."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveDecision}
                    disabled={isPublishing}
                    className="flex items-center space-x-2 px-6 py-2.5 rounded-2xl bg-red-600 hover:bg-red-500 text-slate-900 font-bold text-xs shadow-lg shadow-red-600/30 transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isPublishing ? 'Publishing...' : 'Submit Decision & Apply Penalty'}</span>
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/* Modal: New Jury / RC Protest */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Protest durch Schiedsgericht / Wettfahrtleitung</h3>
                  <p className="text-[11px] text-slate-500">Open official hearing under RRS 60.2 / 60.3</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitJuryProtest} className="space-y-3.5">
              
              {/* Initiator Role */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Protestor (Initiator)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInitiatorType('Jury / Schiedsgericht')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-left ${
                      initiatorType === 'Jury / Schiedsgericht'
                        ? 'bg-red-50 text-red-700 border-red-300 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Jury / Schiedsgericht (RRS 60.3)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInitiatorType('Wettfahrtleitung (RC)')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-left ${
                      initiatorType === 'Wettfahrtleitung (RC)'
                        ? 'bg-red-50 text-red-700 border-red-300 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Wettfahrtleitung (RRS 60.2)
                  </button>
                </div>
              </div>

              {/* Race & Target Sailor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Betroffene Wettfahrt *
                  </label>
                  <select
                    value={jurySelectedFlightId}
                    onChange={(e) => setJurySelectedFlightId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-red-500"
                  >
                    {flights.map((f) => (
                      <option key={f.id} value={f.id}>
                        {isLeague ? `Flight ${f.flightNumber} – Race ${f.raceNumber}` : `Wettfahrt ${f.raceNumber}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Beschuldigter Segler / Boot *
                  </label>
                  <select
                    value={juryProtestedTeamId}
                    onChange={(e) => setJuryProtestedTeamId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-red-500"
                  >
                    {registrations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {!isLeague && r.sailNumber ? `${r.sailNumber} – ` : ''}
                        {r.teamName || r.skipperName} ({r.clubShort})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Rule Violated & Quick pills */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Verletzte Regel *
                </label>
                <input
                  type="text"
                  required
                  value={juryRuleViolated}
                  onChange={(e) => setJuryRuleViolated(e.target.value)}
                  placeholder="z.B. Regel 42 (Unerlaubter Vortrieb)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[
                    'Regel 42 (Vortrieb)',
                    'Regel 14 (Kollision)',
                    'Regel 69 (Fehlverhalten)',
                    'Regel 2 (Fair Sailing)',
                    'Regel 31 (Bahnmarke)',
                    'Segelanweisung (SI)',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setJuryRuleViolated(preset)}
                      className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-medium"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time & Witnesses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Ort &amp; Zeitpunkt
                  </label>
                  <input
                    type="text"
                    value={juryIncidentTime}
                    onChange={(e) => setJuryIncidentTime(e.target.value)}
                    placeholder="z.B. An Luv-Tonne, 14:22 Uhr"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Zeugen / Schiedsrichter
                  </label>
                  <input
                    type="text"
                    value={juryWitnesses}
                    onChange={(e) => setJuryWitnesses(e.target.value)}
                    placeholder="z.B. Jury-Boot 1, Schiedsrichter"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              {/* Incident Description */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Schilderung des Vorfalls *
                </label>
                <textarea
                  rows={3}
                  required
                  value={juryDescription}
                  onChange={(e) => setJuryDescription(e.target.value)}
                  placeholder="Genaue Beobachtung durch das Schiedsgericht / die Wettfahrtleitung..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingJuryProtest}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/20 disabled:opacity-50"
                >
                  {isSubmittingJuryProtest ? 'Erstelle Protest...' : 'Protest offiziell anlegen'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
