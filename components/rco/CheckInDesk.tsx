'use client';

import React, { useState } from 'react';
import { Registration, CheckInStatus, BoatClassConfig } from '@/lib/types';
import {
  Users,
  Search,
  CheckCircle,
  Clock,
  CreditCard,
  UserPlus,
  Printer,
  Download,
  Edit3,
  Trash2,
  X,
  Check,
  Eye,
  Phone,
  Mail,
  AlertTriangle,
  Lock,
  Plus,
  Save,
  Flag,
  MessageSquare,
} from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';
import { exportToCsv } from '@/lib/utils';

interface CheckInDeskProps {
  regattaId: string;
  regattaName: string;
  registrations: Registration[];
  regattaType?: string;
  classes?: BoatClassConfig[];
  defaultBoatClass?: string;
  onDataUpdated: () => void;
  onOpenPrintModal: () => void;
}

export default function CheckInDesk({
  regattaId,
  regattaName,
  registrations,
  regattaType = 'fleet',
  classes = [],
  defaultBoatClass = 'ILCA 7',
  onDataUpdated,
  onOpenPrintModal,
}: CheckInDeskProps) {
  const isYardstick = regattaType === 'yardstick';
  const isLeague = regattaType === 'league';
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [selectedParticipant, setSelectedParticipant] = useState<Registration | null>(null);
  const [isModalEditing, setIsModalEditing] = useState(false);
  const [isModalSaving, setIsModalSaving] = useState(false);
  const [modalPinError, setModalPinError] = useState<string | null>(null);

  // Form state for adding late entries
  const [newTeamName, setNewTeamName] = useState('');
  const [newSkipper, setNewSkipper] = useState('');
  const [newClub, setNewClub] = useState('');
  const [newClubShort, setNewClubShort] = useState('');
  const [newSailNo, setNewSailNo] = useState('');
  const [newClass, setNewClass] = useState(defaultBoatClass || 'ILCA 7');
  const [newYardstick, setNewYardstick] = useState<number>(100);
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmergencyName, setNewEmergencyName] = useState('');
  const [newEmergencyPhone, setNewEmergencyPhone] = useState('');
  const [newCompetitorPin, setNewCompetitorPin] = useState('');
  const [newContactInfo, setNewContactInfo] = useState('');

  // Inline table edit state
  const [editTeamName, setEditTeamName] = useState('');
  const [editSailNo, setEditSailNo] = useState('');
  const [editSkipper, setEditSkipper] = useState('');
  const [editClub, setEditClub] = useState('');
  const [editClubShort, setEditClubShort] = useState('');
  const [editBoatClass, setEditBoatClass] = useState('');
  const [editYardstick, setEditYardstick] = useState<number>(100);

  // Full detail modal edit state
  const [modalForm, setModalForm] = useState<{
    teamName: string;
    skipperName: string;
    club: string;
    clubShort: string;
    sailNumber: string;
    boatClass: string;
    yardstick: string;
    checkInStatus: CheckInStatus;
    contactEmail: string;
    contactPhone: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    contactInfo: string;
    competitorPin: string;
    crewMembers: string[];
    colorHex: string;
  } | null>(null);

  const openParticipantModal = (reg: Registration, startInEdit = false) => {
    setSelectedParticipant(reg);
    setModalForm({
      teamName: reg.teamName || reg.skipperName || '',
      skipperName: reg.skipperName || '',
      club: reg.club || '',
      clubShort: reg.clubShort || '',
      sailNumber: reg.sailNumber || '',
      boatClass: reg.boatClass || defaultBoatClass || '',
      yardstick: reg.yardstick !== undefined ? String(reg.yardstick) : '100',
      checkInStatus: reg.checkInStatus || 'registered',
      contactEmail: reg.contactEmail || '',
      contactPhone: reg.contactPhone || '',
      emergencyContactName: reg.emergencyContactName || '',
      emergencyContactPhone: reg.emergencyContactPhone || '',
      contactInfo: reg.contactInfo || '',
      competitorPin: reg.competitorPin || '',
      crewMembers: Array.isArray(reg.crewMembers) ? [...reg.crewMembers] : [],
      colorHex: reg.colorHex || '#0284c7',
    });
    setModalPinError(null);
    setIsModalEditing(startInEdit);
  };

  const filteredRegistrations = registrations.filter((r) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      (r.teamName?.toLowerCase().includes(query) || false) ||
      r.skipperName.toLowerCase().includes(query) ||
      (r.sailNumber?.toLowerCase().includes(query) || false) ||
      r.club.toLowerCase().includes(query) ||
      r.clubShort.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    const status = r.checkInStatus || 'registered';
    if (filterStatus === 'checked_in') return status === 'checked_in';
    if (filterStatus === 'paid') return status === 'paid';
    if (filterStatus === 'registered') return status === 'registered';

    return true;
  });

  const checkedInCount = registrations.filter((r) => r.checkInStatus === 'checked_in').length;
  const paidCount = registrations.filter((r) => r.checkInStatus === 'paid' || r.checkInStatus === 'checked_in').length;

  const handleToggleStatus = async (teamId: string, current: CheckInStatus = 'registered') => {
    let next: CheckInStatus = 'paid';
    if (current === 'registered') next = 'paid';
    else if (current === 'paid') next = 'checked_in';
    else if (current === 'checked_in') next = 'registered';

    await regattaService.updateRegistrationStatus(teamId, next);
    onDataUpdated();
  };

  const handleCreateLateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() && !newSkipper.trim()) return;

    const resolvedTeam = newTeamName.trim() || newSkipper.trim();
    const resolvedSkipper = newSkipper.trim() || newTeamName.trim();
    const resolvedClub = newClub.trim() || 'Guest Club';
    const resolvedShort = (newClubShort.trim() || resolvedClub.substring(0, 4)).toUpperCase();
    const resolvedSail = isLeague
      ? (newSailNo.trim() || undefined)
      : (newSailNo.trim() || `GER-${Math.floor(Math.random() * 9000 + 1000)}`);

    await regattaService.addRegistration(regattaId, {
      teamName: resolvedTeam,
      skipperName: resolvedSkipper,
      club: resolvedClub,
      clubShort: resolvedShort,
      sailNumber: resolvedSail,
      boatClass: newClass || defaultBoatClass || 'One-Design',
      yardstick: isYardstick ? newYardstick : undefined,
      contactEmail: newEmail.trim() || undefined,
      contactPhone: newPhone.trim() || undefined,
      emergencyContactName: newEmergencyName.trim() || undefined,
      emergencyContactPhone: newEmergencyPhone.trim() || undefined,
      competitorPin: newCompetitorPin.trim() || undefined,
      contactInfo: newContactInfo.trim() || undefined,
      checkInStatus: 'checked_in',
      crewMembers: [],
      colorHex: '#0284c7',
    });

    setIsAddModalOpen(false);
    setNewTeamName('');
    setNewSkipper('');
    setNewClub('');
    setNewClubShort('');
    setNewSailNo('');
    setNewEmail('');
    setNewPhone('');
    setNewEmergencyName('');
    setNewEmergencyPhone('');
    setNewCompetitorPin('');
    setNewContactInfo('');
    onDataUpdated();
  };

  const handleStartEdit = (reg: Registration) => {
    setEditingTeamId(reg.id);
    setEditTeamName(reg.teamName || reg.skipperName || '');
    setEditSailNo(reg.sailNumber || '');
    setEditSkipper(reg.skipperName);
    setEditClub(reg.club);
    setEditClubShort(reg.clubShort);
    setEditBoatClass(reg.boatClass);
    setEditYardstick(reg.yardstick || 100);
  };

  const handleSaveEdit = async (teamId: string) => {
    const cleanClub = editClub.trim() || 'Guest Club';
    const cleanShort = (editClubShort.trim() || cleanClub.substring(0, 4)).toUpperCase();
    const cleanSkipper = editSkipper.trim() || editTeamName.trim() || 'Skipper';
    const cleanTeamName = editTeamName.trim() || cleanSkipper;

    await regattaService.updateRegistration(teamId, {
      teamName: cleanTeamName,
      sailNumber: !isLeague ? (editSailNo.trim() || undefined) : undefined,
      skipperName: cleanSkipper,
      club: cleanClub,
      clubShort: cleanShort,
      boatClass: editBoatClass.trim() || defaultBoatClass,
      ...(isYardstick ? { yardstick: editYardstick } : {}),
    });
    setEditingTeamId(null);
    onDataUpdated();
  };

  const handleSaveModalEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParticipant || !modalForm) return;

    const cleanPin = modalForm.competitorPin.trim();
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setModalPinError('Protest PIN must be exactly 4 digits (or leave empty).');
      return;
    }

    setIsModalSaving(true);
    setModalPinError(null);
    try {
      const cleanClub = modalForm.club.trim() || 'Guest Club';
      const cleanShort = (modalForm.clubShort.trim() || cleanClub.substring(0, 4)).toUpperCase();
      const cleanSkipper = modalForm.skipperName.trim() || modalForm.teamName.trim() || 'Skipper';
      const cleanTeam = modalForm.teamName.trim() || cleanSkipper;
      const cleanCrew = modalForm.crewMembers.map((c) => c.trim()).filter(Boolean);
      const parsedYardstick = parseInt(modalForm.yardstick, 10);

      const updates: Partial<Registration> = {
        teamName: cleanTeam,
        skipperName: cleanSkipper,
        club: cleanClub,
        clubShort: cleanShort,
        sailNumber: !isLeague ? (modalForm.sailNumber.trim() || undefined) : undefined,
        boatClass: modalForm.boatClass.trim() || selectedParticipant.boatClass,
        yardstick: isYardstick && !isNaN(parsedYardstick) ? parsedYardstick : selectedParticipant.yardstick,
        checkInStatus: modalForm.checkInStatus,
        contactEmail: modalForm.contactEmail.trim() || undefined,
        contactPhone: modalForm.contactPhone.trim() || undefined,
        emergencyContactName: modalForm.emergencyContactName.trim() || undefined,
        emergencyContactPhone: modalForm.emergencyContactPhone.trim() || undefined,
        contactInfo: modalForm.contactInfo.trim() || undefined,
        competitorPin: cleanPin || undefined,
        crewMembers: cleanCrew,
        colorHex: modalForm.colorHex || '#0284c7',
      };

      await regattaService.updateRegistration(selectedParticipant.id, updates);

      setSelectedParticipant((prev) => (prev ? { ...prev, ...updates } : null));
      setIsModalEditing(false);
      onDataUpdated();
    } catch (err) {
      console.error('Failed to update participant details:', err);
    } finally {
      setIsModalSaving(false);
    }
  };

  const handleDelete = async (teamId: string, teamName: string) => {
    if (confirm(`Do you really want to remove team "${teamName}" from the entry list?`)) {
      await regattaService.deleteRegistration(teamId);
      if (selectedParticipant?.id === teamId) {
        setSelectedParticipant(null);
        setIsModalEditing(false);
      }
      onDataUpdated();
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'No.',
      ...(!isLeague ? ['Sail Number'] : []),
      'Team / Boat Name',
      'Skipper / Helmsman',
      'Club',
      'Abbr.',
      'Class',
      ...(isYardstick ? ['Yardstick'] : []),
      'Email',
      'Phone',
      'Emergency Contact',
      'Status',
    ];
    const rows = registrations.map((r, idx) => [
      idx + 1,
      ...(!isLeague ? [r.sailNumber || '-'] : []),
      r.teamName || '-',
      r.skipperName,
      r.club,
      r.clubShort,
      r.boatClass,
      ...(isYardstick ? [r.yardstick || '-'] : []),
      r.contactEmail || '-',
      r.contactPhone || '-',
      r.emergencyContactName ? `${r.emergencyContactName} (${r.emergencyContactPhone || '-'})` : '-',
      r.checkInStatus === 'checked_in' ? 'Checked In' : r.checkInStatus === 'paid' ? 'Paid' : 'Registration Open',
    ]);
    exportToCsv(`EntryList_${regattaName.replace(/\s+/g, '_')}`, headers, rows);
  };

  const hasMultiClasses = classes.length > 1;

  return (
    <div className="space-y-6 text-slate-900">

      {/* Top Stat Cards & Action Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Entries</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{registrations.length} Teams</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Checked In On-Site</div>
            <div className="text-2xl font-black text-emerald-400 mt-1">
              {checkedInCount} / {registrations.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Entry Fee Paid</div>
            <div className="text-2xl font-black text-indigo-400 mt-1">
              {paidCount} / {registrations.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Control Toolbar */}
      <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search sail number, skipper or club..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1 bg-slate-50 p-1 rounded-xl border border-slate-300 overflow-x-auto max-w-full">
          {[
            { key: 'all', label: `All (${registrations.length})` },
            { key: 'checked_in', label: `Checked In (${checkedInCount})` },
            { key: 'paid', label: `Paid (${paidCount})` },
            { key: 'registered', label: 'Pending' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                filterStatus === tab.key
                  ? 'bg-sky-600 text-slate-900 shadow-md shadow-sky-600/30'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setNewClass(defaultBoatClass || classes[0]?.name || 'ILCA 7');
              setIsAddModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 text-xs font-bold shadow-lg shadow-sky-600/30 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Late Entry +</span>
          </button>

          <button
            onClick={onOpenPrintModal}
            title="Print official entry list"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-300 text-xs"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportCsv}
            title="Export entry list as CSV"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-300 text-xs"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Entry List Table */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-300 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3 w-10 text-center">#</th>
                {!isLeague && <th className="py-3 px-3">Sail Number</th>}
                <th className="py-3 px-3">Team / Boat Name</th>
                <th className="py-3 px-3">Skipper / Helmsman</th>
                <th className="py-3 px-3">Club</th>
                {(hasMultiClasses || isYardstick) && <th className="py-3 px-3">Class</th>}
                {isYardstick && <th className="py-3 px-3 text-center">Yardstick</th>}
                <th className="py-3 px-3 text-center">Check-In Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRegistrations.map((team, idx) => {
                const isEditing = editingTeamId === team.id;
                const status = team.checkInStatus || 'registered';

                return (
                  <tr key={team.id} className="hover:bg-slate-100/40 transition-colors">
                    {/* Index */}
                    <td className="py-3 px-3 text-center font-mono text-slate-500 font-bold">
                      {idx + 1}
                    </td>

                    {/* Sail Number */}
                    {!isLeague && (
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editSailNo}
                            onChange={(e) => setEditSailNo(e.target.value)}
                            placeholder="Sail No."
                            className="w-28 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900 font-mono"
                          />
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-700 border border-slate-300">
                            {team.sailNumber || '-'}
                          </span>
                        )}
                      </td>
                    )}

                    {/* Team Name */}
                    <td className="py-3 px-3 font-bold text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editTeamName}
                          onChange={(e) => setEditTeamName(e.target.value)}
                          placeholder="Team / Boat"
                          className="w-36 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => openParticipantModal(team, false)}
                          className="text-left font-bold text-slate-900 hover:text-sky-600 hover:underline flex items-center space-x-1.5"
                          title="View & edit all check-in details"
                        >
                          <span>{team.teamName}</span>
                        </button>
                      )}
                    </td>

                    {/* Skipper */}
                    <td className="py-3 px-3 text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editSkipper}
                          onChange={(e) => setEditSkipper(e.target.value)}
                          placeholder="Skipper"
                          className="w-36 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => openParticipantModal(team, false)}
                          className="text-left text-slate-600 hover:text-sky-600 hover:underline"
                          title="View & edit details"
                        >
                          {team.skipperName}
                        </button>
                      )}
                    </td>

                    {/* Club */}
                    <td className="py-3 px-3 text-slate-500">
                      {isEditing ? (
                        <div className="flex items-center space-x-1">
                          <input
                            type="text"
                            value={editClub}
                            onChange={(e) => setEditClub(e.target.value)}
                            placeholder="Club name"
                            className="w-36 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900"
                          />
                          <input
                            type="text"
                            maxLength={6}
                            value={editClubShort}
                            onChange={(e) => setEditClubShort(e.target.value.toUpperCase())}
                            placeholder="Code"
                            className="w-16 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900 font-mono uppercase text-center"
                          />
                        </div>
                      ) : (
                        <span>
                          {team.club} ({team.clubShort})
                        </span>
                      )}
                    </td>

                    {/* Class */}
                    {(hasMultiClasses || isYardstick) && (
                      <td className="py-3 px-3 text-slate-600">
                        {isEditing ? (
                          hasMultiClasses ? (
                            <select
                              value={editBoatClass}
                              onChange={(e) => setEditBoatClass(e.target.value)}
                              className="bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900 font-semibold"
                            >
                              {classes.map((c, i) => (
                                <option key={i} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={editBoatClass}
                              onChange={(e) => setEditBoatClass(e.target.value)}
                              className="w-28 bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900"
                            />
                          )
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            {team.boatClass}
                          </span>
                        )}
                      </td>
                    )}

                    {/* Yardstick */}
                    {isYardstick && (
                      <td className="py-3 px-3 text-center font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editYardstick}
                            onChange={(e) => setEditYardstick(Number(e.target.value))}
                            className="w-16 bg-slate-50 border border-sky-500 rounded px-1 py-1 text-xs text-slate-900 text-center font-mono"
                          />
                        ) : (
                          <span className="text-slate-600">{team.yardstick || '-'}</span>
                        )}
                      </td>
                    )}

                    {/* Check-In Status Click Toggle */}
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(team.id, status)}
                        className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                          status === 'checked_in'
                            ? 'bg-emerald-500/20 text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/30'
                            : status === 'paid'
                            ? 'bg-indigo-500/20 text-indigo-700 border-indigo-500/40 hover:bg-indigo-500/30'
                            : 'bg-slate-100 text-slate-600 border-slate-300 hover:text-slate-900'
                        }`}
                        title="Click to toggle: Pending -> Paid -> Checked In"
                      >
                        {status === 'checked_in' && <CheckCircle className="w-3.5 h-3.5" />}
                        {status === 'paid' && <CreditCard className="w-3.5 h-3.5" />}
                        {status === 'registered' && <Clock className="w-3.5 h-3.5" />}
                        <span>
                          {status === 'checked_in'
                            ? 'Checked In'
                            : status === 'paid'
                            ? 'Paid'
                            : 'Registration Open'}
                        </span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => handleSaveEdit(team.id)}
                              className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                              title="Save changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingTeamId(null)}
                              className="p-1.5 rounded bg-slate-100 text-slate-500 hover:text-slate-900"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openParticipantModal(team, false)}
                              className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-600 hover:text-sky-700 transition-colors"
                              title="View & edit all check-in details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleStartEdit(team)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900"
                              title="Quick edit row"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(team.id, team.teamName || team.skipperName)}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:text-red-700"
                              title="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Late Entry Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-lg p-6 shadow-2xl text-slate-900 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 mb-4">
              <UserPlus className="w-5 h-5 text-sky-500" />
              <h3 className="text-base font-bold text-slate-900">Late Entry / On-Site Registration</h3>
            </div>

            <form onSubmit={handleCreateLateEntry} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Team / Boat Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Windjammer"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className={`grid ${!isLeague ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Skipper / Helmsman *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="First Last"
                    value={newSkipper}
                    onChange={(e) => setNewSkipper(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {!isLeague && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Sail Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. GER 21999"
                      value={newSailNo}
                      onChange={(e) => setNewSailNo(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}
              </div>

              <div className={`grid ${isYardstick ? 'grid-cols-3' : 'grid-cols-2'} gap-3`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Club
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Kieler Yacht-Club"
                    value={newClub}
                    onChange={(e) => setNewClub(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Short Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. KYC"
                    value={newClubShort}
                    onChange={(e) => setNewClubShort(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 uppercase font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>

                {isYardstick && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Yardstick
                    </label>
                    <input
                      type="number"
                      value={newYardstick}
                      onChange={(e) => setNewYardstick(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2 py-2 text-xs text-slate-900 text-center font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}
              </div>

              {(hasMultiClasses || isYardstick) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Boat Class
                  </label>
                  {hasMultiClasses ? (
                    <select
                      value={newClass}
                      onChange={(e) => setNewClass(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                    >
                      {classes.map((c, i) => (
                        <option key={i} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={newClass}
                      onChange={(e) => setNewClass(e.target.value)}
                      placeholder="e.g. Folkboat, J/70"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="skipper@example.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Phone / Mobile
                  </label>
                  <input
                    type="tel"
                    placeholder="+49 170 ..."
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    placeholder="Onshore contact name"
                    value={newEmergencyName}
                    onChange={(e) => setNewEmergencyName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Emergency Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+49 171 ..."
                    value={newEmergencyPhone}
                    onChange={(e) => setNewEmergencyPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Protest PIN (4-Digit)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="4 digits"
                    value={newCompetitorPin}
                    onChange={(e) => setNewCompetitorPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono tracking-widest focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Additional Check-In Notes
                  </label>
                  <input
                    type="text"
                    placeholder="Optional notes..."
                    value={newContactInfo}
                    onChange={(e) => setNewContactInfo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-300">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-md shadow-sky-600/30"
                >
                  Check In Late Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Participant Check-In Detail & Edit Modal */}
      {selectedParticipant && modalForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-2xl p-6 sm:p-7 shadow-2xl text-slate-900 relative max-h-[92vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => {
                setSelectedParticipant(null);
                setIsModalEditing(false);
              }}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 pr-10">
              <div className="flex items-center space-x-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-base shadow-sm shrink-0"
                  style={{ backgroundColor: (isModalEditing ? modalForm.colorHex : selectedParticipant.colorHex) || '#0284c7' }}
                >
                  {(isModalEditing ? modalForm.clubShort : selectedParticipant.clubShort)?.slice(0, 4) || 'BOAT'}
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {selectedParticipant.teamName || selectedParticipant.skipperName}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {selectedParticipant.boatClass} &bull; {selectedParticipant.club} ({selectedParticipant.clubShort})
                    {selectedParticipant.sailNumber ? ` • ${selectedParticipant.sailNumber}` : ''}
                  </p>
                </div>
              </div>

              {!isModalEditing && (
                <button
                  type="button"
                  onClick={() => setIsModalEditing(true)}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm flex items-center space-x-1.5 transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit All Check-In Info</span>
                </button>
              )}
            </div>

            {isModalEditing ? (
              <form onSubmit={handleSaveModalEdit} className="space-y-4">
                {/* Team, Skipper, Sail Number */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                    <Flag className="w-3.5 h-3.5 text-sky-600" />
                    <span>Boat, Skipper &amp; Club Information</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Team / Boat Name *</label>
                      <input
                        type="text"
                        required
                        value={modalForm.teamName}
                        onChange={(e) => setModalForm({ ...modalForm, teamName: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Skipper / Helmsman *</label>
                      <input
                        type="text"
                        required
                        value={modalForm.skipperName}
                        onChange={(e) => setModalForm({ ...modalForm, skipperName: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Club Name *</label>
                      <input
                        type="text"
                        required
                        value={modalForm.club}
                        onChange={(e) => setModalForm({ ...modalForm, club: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Club Short Code *</label>
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={modalForm.clubShort}
                        onChange={(e) => setModalForm({ ...modalForm, clubShort: e.target.value.toUpperCase() })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono uppercase focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {!isLeague && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Sail Number</label>
                        <input
                          type="text"
                          value={modalForm.sailNumber}
                          onChange={(e) => setModalForm({ ...modalForm, sailNumber: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Boat Class</label>
                      {hasMultiClasses ? (
                        <select
                          value={modalForm.boatClass}
                          onChange={(e) => setModalForm({ ...modalForm, boatClass: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                        >
                          {classes.map((c, i) => (
                            <option key={i} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={modalForm.boatClass}
                          onChange={(e) => setModalForm({ ...modalForm, boatClass: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                        />
                      )}
                    </div>
                    {isYardstick && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Yardstick Rating</label>
                        <input
                          type="number"
                          value={modalForm.yardstick}
                          onChange={(e) => setModalForm({ ...modalForm, yardstick: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Check-In Status</label>
                      <select
                        value={modalForm.checkInStatus}
                        onChange={(e) => setModalForm({ ...modalForm, checkInStatus: e.target.value as CheckInStatus })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                      >
                        <option value="registered">Registration Open</option>
                        <option value="paid">Paid</option>
                        <option value="checked_in">Checked In</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Crew Members */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                      <Users className="w-3.5 h-3.5 text-sky-600" />
                      <span>Crew Members</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setModalForm({ ...modalForm, crewMembers: [...modalForm.crewMembers, ''] })
                      }
                      className="text-[11px] font-bold text-sky-600 hover:underline flex items-center space-x-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Crew</span>
                    </button>
                  </div>

                  {modalForm.crewMembers.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No additional crew members listed.</p>
                  ) : (
                    <div className="space-y-2">
                      {modalForm.crewMembers.map((cm, idx) => (
                        <div key={idx} className="flex items-center space-x-2">
                          <input
                            type="text"
                            placeholder={`Crew Member ${idx + 1}`}
                            value={cm}
                            onChange={(e) => {
                              const next = [...modalForm.crewMembers];
                              next[idx] = e.target.value;
                              setModalForm({ ...modalForm, crewMembers: next });
                            }}
                            className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setModalForm({
                                ...modalForm,
                                crewMembers: modalForm.crewMembers.filter((_, i) => i !== idx),
                              });
                            }}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                            title="Remove crew member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Contact & Emergency Info */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-600" />
                    <span>Contact &amp; Emergency Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                      <input
                        type="email"
                        value={modalForm.contactEmail}
                        onChange={(e) => setModalForm({ ...modalForm, contactEmail: e.target.value })}
                        placeholder="skipper@example.com"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone / Mobile</label>
                      <input
                        type="tel"
                        value={modalForm.contactPhone}
                        onChange={(e) => setModalForm({ ...modalForm, contactPhone: e.target.value })}
                        placeholder="+49 170 ..."
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        value={modalForm.emergencyContactName}
                        onChange={(e) => setModalForm({ ...modalForm, emergencyContactName: e.target.value })}
                        placeholder="Onshore contact name"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Phone</label>
                      <input
                        type="tel"
                        value={modalForm.emergencyContactPhone}
                        onChange={(e) => setModalForm({ ...modalForm, emergencyContactPhone: e.target.value })}
                        placeholder="+49 171 ..."
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">4-Digit Protest PIN</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={modalForm.competitorPin}
                        onChange={(e) => {
                          setModalForm({ ...modalForm, competitorPin: e.target.value.replace(/\D/g, '').slice(0, 4) });
                          setModalPinError(null);
                        }}
                        placeholder="4 digits"
                        className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-mono tracking-widest text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                      {modalPinError && <p className="text-[10px] text-red-600 font-bold mt-1">{modalPinError}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Additional Check-In Notes</label>
                      <input
                        type="text"
                        value={modalForm.contactInfo}
                        onChange={(e) => setModalForm({ ...modalForm, contactInfo: e.target.value })}
                        placeholder="Additional notes, medical or boat notes..."
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Modal Edit Actions */}
                <div className="flex items-center justify-end space-x-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    disabled={isModalSaving}
                    onClick={() => setIsModalEditing(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isModalSaving}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isModalSaving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Boat, Club & Registration Summary */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                    <Flag className="w-3.5 h-3.5 text-sky-600" />
                    <span>Boat &amp; Club Information</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs pt-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Team / Boat Name:</span>
                      <span className="font-bold text-slate-900">{selectedParticipant.teamName || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Boat Class:</span>
                      <span className="font-bold text-slate-900">{selectedParticipant.boatClass}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Club:</span>
                      <span className="font-semibold text-slate-900">{selectedParticipant.club}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Club Short Code:</span>
                      <span className="font-mono font-bold text-slate-900">{selectedParticipant.clubShort}</span>
                    </div>
                    {!isLeague && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sail Number:</span>
                        <span className="font-mono font-bold text-slate-900">{selectedParticipant.sailNumber || 'Not provided'}</span>
                      </div>
                    )}
                    {isYardstick && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Yardstick Rating:</span>
                        <span className="font-mono font-bold text-indigo-600">{selectedParticipant.yardstick ?? 'Not provided'}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Skipper & Crew */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-600" />
                    <span>Skipper &amp; Crew</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Skipper / Helmsman:</span>
                      <span className="font-bold text-slate-900">{selectedParticipant.skipperName}</span>
                    </div>
                    {selectedParticipant.crewMembers && selectedParticipant.crewMembers.length > 0 ? (
                      <div className="pt-1.5 border-t border-slate-200">
                        <span className="text-slate-500 block mb-1 font-semibold">Crew Members:</span>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-800 font-medium">
                          {selectedParticipant.crewMembers.map((cm, i) => (
                            <li key={i}>{cm}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="pt-1 text-[11px] text-slate-400 italic">No additional crew members registered.</div>
                    )}
                  </div>
                </div>

                {/* Contact Details */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-600" />
                    <span>Competitor Contact Details</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center space-x-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>Phone / Mobile:</span>
                      </span>
                      {selectedParticipant.contactPhone ? (
                        <a
                          href={`tel:${selectedParticipant.contactPhone}`}
                          className="font-bold text-sky-600 hover:underline flex items-center space-x-1"
                        >
                          <span>{selectedParticipant.contactPhone}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">Not provided</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center space-x-1">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>Email:</span>
                      </span>
                      {selectedParticipant.contactEmail ? (
                        <a
                          href={`mailto:${selectedParticipant.contactEmail}`}
                          className="font-bold text-sky-600 hover:underline flex items-center space-x-1"
                        >
                          <span>{selectedParticipant.contactEmail}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">Not provided</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact & Protest PIN */}
                <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-red-700 uppercase tracking-wider flex items-center space-x-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    <span>Emergency Contact &amp; Verification</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Emergency Contact Name:</span>
                      <span className="font-bold text-slate-900">
                        {selectedParticipant.emergencyContactName || 'Not provided'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Emergency Phone Number:</span>
                      {selectedParticipant.emergencyContactPhone ? (
                        <a
                          href={`tel:${selectedParticipant.emergencyContactPhone}`}
                          className="font-bold text-red-700 hover:underline font-mono"
                        >
                          {selectedParticipant.emergencyContactPhone}
                        </a>
                      ) : (
                        <span className="text-slate-400">Not provided</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-red-200/60">
                      <span className="text-slate-600 font-semibold flex items-center space-x-1">
                        <Lock className="w-3 h-3 text-amber-600" />
                        <span>Competitor Protest PIN:</span>
                      </span>
                      {selectedParticipant.competitorPin ? (
                        <span className="font-mono font-black text-slate-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-lg tracking-widest">
                          {selectedParticipant.competitorPin}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not set</span>
                      )}
                    </div>
                    <div className="pt-1.5 border-t border-red-200/60 text-[11px] text-slate-600 flex items-start space-x-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-slate-700">Additional Notes: </span>
                        <span>{selectedParticipant.contactInfo || 'None'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Check-In Status & Metadata Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div className="text-[11px] text-slate-500">
                    {selectedParticipant.createdAt
                      ? `Registered: ${new Date(selectedParticipant.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`
                      : 'Check-In Status'}
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-500">Status:</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const current = selectedParticipant.checkInStatus || 'registered';
                        const nextStatus: CheckInStatus =
                          current === 'registered' ? 'paid' : current === 'paid' ? 'checked_in' : 'registered';
                        await handleToggleStatus(selectedParticipant.id, current);
                        setSelectedParticipant((prev) => (prev ? { ...prev, checkInStatus: nextStatus } : null));
                        setModalForm((prev) => (prev ? { ...prev, checkInStatus: nextStatus } : null));
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors border ${
                        selectedParticipant.checkInStatus === 'checked_in'
                          ? 'bg-emerald-100 border-emerald-300 text-emerald-800 hover:bg-emerald-200'
                          : selectedParticipant.checkInStatus === 'paid'
                          ? 'bg-indigo-100 border-indigo-300 text-indigo-800 hover:bg-indigo-200'
                          : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      {selectedParticipant.checkInStatus === 'checked_in'
                        ? 'Checked In ✓'
                        : selectedParticipant.checkInStatus === 'paid'
                        ? 'Paid ✓'
                        : 'Registration Open'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
