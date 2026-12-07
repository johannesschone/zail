'use client';

import React, { useState, useEffect } from 'react';
import { X, Settings, Scale, ShieldCheck, CheckCircle2, Lock, Building2, MapPin, Flag, Image as ImageIcon, Plus, Trash2, Users } from 'lucide-react';
import { Regatta, BoatClassConfig } from '@/lib/types';
import { regattaService } from '@/lib/supabase/service';

interface RegattaSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  regatta: Regatta;
  onUpdate: () => void;
  onDelete?: () => Promise<void> | void;
}

export default function RegattaSettingsModal({
  isOpen,
  onClose,
  regatta,
  onUpdate,
  onDelete,
}: RegattaSettingsModalProps) {
  const [name, setName] = useState(regatta.name || '');
  const [organizerClub, setOrganizerClub] = useState(regatta.organizerClub || '');
  const [location, setLocation] = useState(regatta.location || '');
  const [address, setAddress] = useState(regatta.address || '');
  const [boatClass, setBoatClass] = useState(regatta.boatClass || '');
  const [accessPin, setAccessPin] = useState(regatta.accessPin || '');
  const [imageUrl, setImageUrl] = useState(regatta.imageUrl || '');
  const [registrationOpensAt, setRegistrationOpensAt] = useState(regatta.registrationOpensAt || '');
  const [registrationDeadline, setRegistrationDeadline] = useState(regatta.registrationDeadline || '');
  const [allowProtests, setAllowProtests] = useState<boolean>(regatta.allowProtests !== false);
  const [totalRacesPlanned, setTotalRacesPlanned] = useState<number>(
    regatta.totalRacesPlanned || regatta.currentRaceInfo?.totalRacesPlanned || 5
  );
  const [classes, setClasses] = useState<BoatClassConfig[]>(() => {
    if (regatta.classes && regatta.classes.length > 0) return regatta.classes;
    if (regatta.boatClass) {
      return [
        {
          name: regatta.boatClass,
          entryFeeEur: regatta.entryFeeEur ?? 45,
          crewSize: 1,
          usesTracking: regatta.usesTracking ?? true,
          discardRule: regatta.discardRule || { enabled: true, racesForFirstDiscard: 4, racesForSecondDiscard: 8 },
        },
      ];
    }
    return [];
  });

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isOpen && regatta) {
      setName(regatta.name || '');
      setOrganizerClub(regatta.organizerClub || '');
      setLocation(regatta.location || '');
      setAddress(regatta.address || '');
      setBoatClass(regatta.boatClass || '');
      setAccessPin(regatta.accessPin || '');
      setImageUrl(regatta.imageUrl || '');
      setRegistrationOpensAt(regatta.registrationOpensAt || '');
      setRegistrationDeadline(regatta.registrationDeadline || '');
      setAllowProtests(regatta.allowProtests !== false);
      setTotalRacesPlanned(regatta.totalRacesPlanned || regatta.currentRaceInfo?.totalRacesPlanned || 5);
      if (regatta.classes && regatta.classes.length > 0) {
        setClasses(regatta.classes);
      } else if (regatta.boatClass) {
        setClasses([
          {
            name: regatta.boatClass,
            entryFeeEur: regatta.entryFeeEur ?? 45,
            crewSize: 1,
            usesTracking: regatta.usesTracking ?? true,
            discardRule: regatta.discardRule || { enabled: true, racesForFirstDiscard: 4, racesForSecondDiscard: 8 },
          },
        ]);
      }
    }
  }, [isOpen, regatta?.id]);

  if (!isOpen) return null;

  const handleAddClass = () => {
    if (regatta.type === 'league') return;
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const validClasses = (regatta.type === 'league' ? classes.slice(0, 1) : classes).filter((c) => c.name.trim().length > 0);
      const primaryBoatClass =
        validClasses.map((c) => c.name.trim()).join(', ') || boatClass || 'One-Design';
      const firstClass = validClasses[0];
      const maxClassRaces = Math.max(...validClasses.map((c) => c.totalRacesPlanned || 5), 1);

      await regattaService.updateRegatta(regatta.id, {
        name,
        organizerClub,
        location,
        address: address.trim() || undefined,
        boatClass: primaryBoatClass,
        classes: validClasses,
        totalRacesPlanned: regatta.type === 'league' ? regatta.totalRacesPlanned : maxClassRaces,
        currentRaceInfo: {
          ...(regatta.currentRaceInfo || { activeRaceNumber: 1, totalRacesPlanned: maxClassRaces }),
          totalRacesPlanned: regatta.type === 'league' ? (regatta.currentRaceInfo?.totalRacesPlanned || 48) : maxClassRaces,
          classes: validClasses,
        },
        accessPin: accessPin.trim() || regatta.accessPin,
        imageUrl: imageUrl.trim() || undefined,
        registrationOpensAt: registrationOpensAt || undefined,
        registrationDeadline: registrationDeadline || undefined,
        allowProtests,
        discardRule: firstClass?.discardRule || regatta.discardRule,
      });
      setSavedSuccess(true);
      onUpdate();
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 800);
    } catch (err) {
      console.error('Failed to update regatta settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-6 right-6 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Regatta Settings</h2>
            <p className="text-xs text-slate-500">Configuration &amp; permissions for this event</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">

          {/* Competitor Protests Toggle (Primary feature) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Competitor Protests
                  </div>
                  <div className="text-xs text-slate-500">
                    Allow sailors to submit protests online
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAllowProtests(!allowProtests)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  allowProtests ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    allowProtests ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 pl-12">
              {allowProtests
                ? 'Enabled: Competitors can submit protests from the public regatta page.'
                : 'Disabled: The "Submit Protest" button is hidden on the public regatta page.'}
            </p>
          </div>

          {/* Regatta Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Regatta Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Organizing Club */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Organizing Club</span>
            </label>
            <input
              type="text"
              value={organizerClub}
              onChange={(e) => setOrganizerClub(e.target.value)}
              placeholder="Organizing club name"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>Venue (City / Sailing Area)</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Venue / sailing area"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Multi-Class Configuration */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-300 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center space-x-2">
                <Flag className="w-4 h-4 text-amber-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {regatta.type === 'league' ? 'Boat Class (Single Class)' : `Boat Classes (${classes.length})`}
                </h4>
              </div>
              {regatta.type !== 'league' && (
                <button
                  type="button"
                  onClick={handleAddClass}
                  className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Class</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {(regatta.type === 'league' ? classes.slice(0, 1) : classes).map((cls, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800">
                      Class {idx + 1}: {cls.name || 'New Class'}
                    </span>
                    {classes.length > 1 && regatta.type !== 'league' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveClass(idx)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        title="Remove class"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Crew Size (incl. helm)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={cls.crewSize ?? 1}
                        onChange={(e) => handleUpdateClass(idx, { crewSize: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 ${regatta.type !== 'league' ? 'sm:grid-cols-4' : 'sm:grid-cols-1'} gap-3`}>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Entry Fee (€)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={cls.entryFeeEur ?? 45}
                        onChange={(e) => handleUpdateClass(idx, { entryFeeEur: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    {regatta.type !== 'league' && (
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
                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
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
                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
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
                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Full Address */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>Street Address (for navigation link)</span>
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, Postal Code, City"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Registration Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Registration Opens
              </label>
              <input
                type="date"
                value={registrationOpensAt}
                onChange={(e) => setRegistrationOpensAt(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Registration Deadline
              </label>
              <input
                type="date"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Background Image URL */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
              <span>Hero Banner Image URL</span>
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
            {imageUrl && (
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                Preview active
              </p>
            )}
          </div>

          {/* Access PIN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>RCO Access PIN</span>
            </label>
            <input
              type="password"
              value={accessPin}
              onChange={(e) => setAccessPin(e.target.value)}
              placeholder="Enter new PIN"
              className="w-48 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving || isDeleting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-black shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
            >
              {savedSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-slate-900" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              )}
            </button>
          </div>

          {/* Danger Zone: Delete Regatta */}
          {onDelete && (
            <div className="mt-6 pt-5 border-t border-red-200 bg-red-50/60 -mx-6 -mb-6 px-6 py-5 rounded-b-3xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-red-700">
                    Danger Zone
                  </h4>
                  <p className="text-[11px] text-red-600/90 mt-0.5">
                    Permanently delete this regatta including all entries, races, results, notices, and protests.
                  </p>
                </div>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-red-600 text-red-600 hover:text-white border border-red-300 text-xs font-bold transition-all flex items-center space-x-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Regatta</span>
                  </button>
                ) : (
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={async () => {
                        setIsDeleting(true);
                        try {
                          await onDelete();
                        } finally {
                          setIsDeleting(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md transition-all flex items-center space-x-1.5 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

        </form>

      </div>
    </div>
  );
}
