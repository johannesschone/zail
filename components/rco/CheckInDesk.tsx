'use client';

import React, { useState } from 'react';
import { Registration, CheckInStatus } from '@/lib/types';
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
  AlertTriangle
} from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';
import { exportToCsv } from '@/lib/utils';

interface CheckInDeskProps {
  regattaId: string;
  regattaName: string;
  registrations: Registration[];
  regattaType?: string;
  onDataUpdated: () => void;
  onOpenPrintModal: () => void;
}

export default function CheckInDesk({
  regattaId,
  regattaName,
  registrations,
  regattaType = 'fleet',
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

  // Form state for adding late entries
  const [newTeamName, setNewTeamName] = useState('');
  const [newSkipper, setNewSkipper] = useState('');
  const [newClub, setNewClub] = useState('');
  const [newClubShort, setNewClubShort] = useState('');
  const [newSailNo, setNewSailNo] = useState('');
  const [newClass, setNewClass] = useState('ILCA 7');
  const [newYardstick, setNewYardstick] = useState<number>(100);

  // Edit state
  const [editSailNo, setEditSailNo] = useState('');
  const [editSkipper, setEditSkipper] = useState('');
  const [editYardstick, setEditYardstick] = useState<number>(100);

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
    const resolvedClub = newClub.trim() || 'Gast-Club';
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
      boatClass: newClass,
      yardstick: newYardstick,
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
    onDataUpdated();
  };

  const handleStartEdit = (reg: Registration) => {
    setEditingTeamId(reg.id);
    setEditSailNo(reg.sailNumber || '');
    setEditSkipper(reg.skipperName);
    setEditYardstick(reg.yardstick || 100);
  };

  const handleSaveEdit = async (teamId: string) => {
    await regattaService.updateRegistration(teamId, {
      sailNumber: editSailNo,
      skipperName: editSkipper,
      yardstick: editYardstick,
    });
    setEditingTeamId(null);
    onDataUpdated();
  };

  const handleDelete = async (teamId: string, teamName: string) => {
    if (confirm(`Do you really want to remove team "${teamName}" from the entry list?`)) {
      await regattaService.deleteRegistration(teamId);
      onDataUpdated();
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'No.',
      ...(!isLeague ? ['Sail Number'] : []),
      'Team / Boat Name',
      'Skipper / Steersman',
      'Club',
      'Abbr.',
      'Class',
      ...(isYardstick ? ['Yardstick'] : []),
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
      r.checkInStatus === 'checked_in' ? 'Checked In' : r.checkInStatus === 'paid' ? 'Paid' : 'Registration Open',
    ]);
    exportToCsv(`EntryList_${regattaName.replace(/\s+/g, '_')}`, headers, rows);
  };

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
            onClick={() => setIsAddModalOpen(true)}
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
                <th className="py-3 px-3">Skipper / Steersman</th>
                <th className="py-3 px-3">Club</th>
                {isYardstick && <th className="py-3 px-3 text-center">Yardstick</th>}
                <th className="py-3 px-3 text-center">Check-In Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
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
                            className="bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900 font-mono"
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
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(team)}
                        className="text-left font-bold text-slate-900 hover:text-sky-600 hover:underline flex items-center space-x-1.5"
                        title="Teilnehmerdetails (Telefon, Notfallkontakt) anzeigen"
                      >
                        <span>{team.teamName}</span>
                      </button>
                    </td>

                    {/* Skipper */}
                    <td className="py-3 px-3 text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editSkipper}
                          onChange={(e) => setEditSkipper(e.target.value)}
                          className="bg-slate-50 border border-sky-500 rounded px-2 py-1 text-xs text-slate-900"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedParticipant(team)}
                          className="text-left text-slate-600 hover:text-sky-600 hover:underline"
                          title="Details anzeigen"
                        >
                          {team.skipperName}
                        </button>
                      )}
                    </td>

                    {/* Club */}
                    <td className="py-3 px-3 text-slate-500">
                      {team.club} ({team.clubShort})
                    </td>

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
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                            : status === 'paid'
                            ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/30'
                            : 'bg-slate-100 text-slate-500 border-slate-300 hover:text-slate-900'
                        }`}
                        title="Click to toggle: Open -> Paid -> Checked In"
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
                              className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-900"
                              title="Save"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingTeamId(null)}
                              className="p-1 rounded bg-slate-100 text-slate-500 hover:text-slate-900"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedParticipant(team)}
                              className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-600 hover:text-sky-700 transition-colors"
                              title="Details & Notfallkontakt anzeigen"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleStartEdit(team)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900"
                              title="Edit entry"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(team.id, team.teamName || team.skipperName)}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300"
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
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-900 relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 mb-4">
              <UserPlus className="w-5 h-5 text-sky-400" />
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
                    Skipper Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Firstname Lastname"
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
                    Verein / Club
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
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-slate-900 shadow-md shadow-sky-600/30"
                >
                  Check In Late Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Participant Detail Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl text-slate-900 relative max-h-[90vh] overflow-y-auto space-y-5">
            <button
              onClick={() => setSelectedParticipant(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 pb-3 border-b border-slate-200">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-base shadow-sm"
                style={{ backgroundColor: selectedParticipant.colorHex || '#0284c7' }}
              >
                {selectedParticipant.clubShort?.slice(0, 3) || 'BOOT'}
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {selectedParticipant.teamName || selectedParticipant.skipperName}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {selectedParticipant.boatClass} • {selectedParticipant.club} ({selectedParticipant.clubShort})
                  {selectedParticipant.sailNumber ? ` • ${selectedParticipant.sailNumber}` : ''}
                </p>
              </div>
            </div>

            {/* Steuermann & Crew */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-sky-600" />
                <span>Besatzung</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Steuermann / Skipper:</span>
                  <span className="font-bold text-slate-900">{selectedParticipant.skipperName}</span>
                </div>
                {selectedParticipant.crewMembers && selectedParticipant.crewMembers.length > 0 ? (
                  <div className="pt-1.5 border-t border-slate-200">
                    <span className="text-slate-500 block mb-1 font-semibold">Crew-Mitglieder:</span>
                    <ul className="list-disc list-inside space-y-0.5 text-slate-800 font-medium">
                      {selectedParticipant.crewMembers.map((cm, i) => (
                        <li key={i}>{cm}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="pt-1 text-[11px] text-slate-400 italic">Keine weiteren Crewmitglieder gemeldet.</div>
                )}
              </div>
            </div>

            {/* Erreichbarkeit & Kontaktdaten */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-sky-600" />
                <span>Kontaktdaten Teilnehmer</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Telefon / Mobil:</span>
                  {selectedParticipant.contactPhone ? (
                    <a
                      href={`tel:${selectedParticipant.contactPhone}`}
                      className="font-bold text-sky-600 hover:underline flex items-center space-x-1"
                    >
                      <span>{selectedParticipant.contactPhone}</span>
                    </a>
                  ) : (
                    <span className="text-slate-400">Keine Angabe</span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">E-Mail:</span>
                  {selectedParticipant.contactEmail ? (
                    <a
                      href={`mailto:${selectedParticipant.contactEmail}`}
                      className="font-bold text-sky-600 hover:underline flex items-center space-x-1"
                    >
                      <span>{selectedParticipant.contactEmail}</span>
                    </a>
                  ) : (
                    <span className="text-slate-400">Keine Angabe</span>
                  )}
                </div>
              </div>
            </div>

            {/* Notfallkontakt (Emergency) */}
            <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-bold text-red-700 uppercase tracking-wider flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>Notfallkontakt (Land / Notfallnummer)</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Notfallkontakt Name:</span>
                  <span className="font-bold text-slate-900">
                    {selectedParticipant.emergencyContactName || 'Keine Angabe'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Notfall Telefonnummer:</span>
                  {selectedParticipant.emergencyContactPhone ? (
                    <a
                      href={`tel:${selectedParticipant.emergencyContactPhone}`}
                      className="font-bold text-red-700 hover:underline font-mono"
                    >
                      {selectedParticipant.emergencyContactPhone}
                    </a>
                  ) : (
                    <span className="text-slate-400">Keine Angabe</span>
                  )}
                </div>
                {selectedParticipant.competitorPin && (
                  <div className="flex items-center justify-between pt-1.5 border-t border-red-200/60">
                    <span className="text-slate-600 font-semibold">Teilnehmer Protest-PIN:</span>
                    <span className="font-mono font-black text-slate-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-lg tracking-widest">
                      {selectedParticipant.competitorPin}
                    </span>
                  </div>
                )}
                {selectedParticipant.contactInfo && (
                  <div className="pt-1.5 border-t border-red-200/60 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">Zusatzinfo: </span>
                    {selectedParticipant.contactInfo}
                  </div>
                )}
              </div>
            </div>

            {/* Check-In Status */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-bold text-slate-500">Check-In Status:</span>
              <button
                type="button"
                onClick={async () => {
                  const current = selectedParticipant.checkInStatus || 'registered';
                  const nextStatus = current === 'registered' ? 'paid' : current === 'paid' ? 'checked_in' : 'registered';
                  await handleToggleStatus(selectedParticipant.id, current);
                  setSelectedParticipant((prev) => (prev ? { ...prev, checkInStatus: nextStatus } : null));
                }}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
              >
                {selectedParticipant.checkInStatus === 'checked_in'
                  ? 'Checked In ✓'
                  : selectedParticipant.checkInStatus === 'paid'
                  ? 'Bezahlt ✓'
                  : 'Meldung offen'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
