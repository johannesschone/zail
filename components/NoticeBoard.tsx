'use client';

import React, { useState } from 'react';
import {
  FileText,
  Link as LinkIcon,
  Plus,
  Filter,
  AlertCircle,
  Clock,
  ShieldAlert,
  ExternalLink,
  Scale,
  Calendar,
  MapPin,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { RegattaDocument, ProtestEntry, FlagpoleState } from '@/lib/types';
import { formatTime } from '@/lib/utils';
import { regattaService } from '@/lib/supabase/service';
import DigitalFlagpole from '@/components/DigitalFlagpole';

interface NoticeBoardProps {
  regattaId: string;
  documents: RegattaDocument[];
  onDocumentAdded: () => void;
  canManage?: boolean;
  protests?: ProtestEntry[];
  flagpole?: FlagpoleState;
  flagpolesByClass?: { [className: string]: FlagpoleState };
}

export default function NoticeBoard({
  regattaId,
  documents,
  onDocumentAdded,
  canManage = false,
  protests = [],
  flagpole,
  flagpolesByClass,
}: NoticeBoardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [category, setCategory] = useState<string>('Notice');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scheduledProtestsCount = protests.filter(
    (p) => p.status === 'scheduled' || p.status === 'pending'
  ).length;

  const standardCategories = ['NOR', 'SI', 'Course Info', 'Jury Dec', 'Notice'];
  const extraCategories = Array.from(new Set(
    documents
      .map((d) => d.category)
      .filter((c) => c && !standardCategories.includes(c))
  ));

  const categories = [
    { key: 'all', label: 'All Documents' },
    {
      key: 'Hearings',
      label: `Hearing Schedule${protests.length > 0 ? ` (${protests.length})` : ''}`,
    },
    { key: 'NOR', label: 'Notice of Race (NOR)' },
    { key: 'SI', label: 'Sailing Instructions (SI)' },
    { key: 'Course Info', label: 'Course Info' },
    { key: 'Jury Dec', label: 'Jury / Protests' },
    { key: 'Notice', label: 'General Notices' },
    ...extraCategories.map((c) => ({ key: c, label: c })),
  ];

  const filteredDocs =
    selectedCategory === 'all'
      ? documents
      : documents.filter((d) => d.category === selectedCategory);

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    setIsSubmitting(true);
    try {
      const finalCategory = (isCustomCategory ? customCategory.trim() : category) || 'Notice';
      await regattaService.addDocument(regattaId, {
        title,
        category: finalCategory,
        fileUrl: documentUrl || '#',
        fileType: documentUrl ? 'Link' : 'Notice',
        fileSizeKb: 0,
      });
      setTitle('');
      setDocumentUrl('');
      setIsCustomCategory(false);
      setCustomCategory('');
      setShowAddModal(false);
      onDocumentAdded();
    } catch (err) {
      console.error('Failed to add document:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'NOR':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'SI':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'Jury Dec':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'Course Info':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default:
        return 'bg-amber-100 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Notice Board Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-6 h-6 text-sky-600" />
            <h2 className="text-xl font-bold text-slate-900">Official Notice Board (ONB)</h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Official Race Committee notices, Sailing Instructions, amendments, jury hearing schedule & decisions.
          </p>
        </div>

        {/* Only RCO / authorized users can post documents */}
        {canManage && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 text-sm font-bold shadow-lg shadow-sky-600/20 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Post Document / Notice</span>
          </button>
        )}
      </div>

      {/* Live Digital Flagpole(s) for Competitors */}
      {(() => {
        const isActiveFp = (fp?: FlagpoleState) =>
          Boolean(
            fp &&
              (fp.topFlag ||
                fp.bottomFlag ||
                fp.rightTopFlag ||
                fp.rightBottomFlag ||
                fp.isStartSequence ||
                fp.raceStartedAt ||
                (fp.countdownSeconds && fp.countdownSeconds > 0))
          );
        const activeEntries = flagpolesByClass
          ? Object.entries(flagpolesByClass).filter(([, fp]) => isActiveFp(fp))
          : [];
        if (activeEntries.length > 0) {
          return (
            <div className={activeEntries.length > 1 ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : 'space-y-4'}>
              {activeEntries.map(([clsKey, fp]) => (
                <DigitalFlagpole
                  key={clsKey}
                  flagpole={{ ...fp, activeClassName: fp.activeClassName || (clsKey !== 'ALL' ? clsKey : undefined) }}
                  mode="display"
                />
              ))}
            </div>
          );
        }
        return <DigitalFlagpole flagpole={flagpole} mode="display" />;
      })()}

      {/* Categories Filter */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
        <Filter className="w-4 h-4 text-slate-500 shrink-0 mr-1" />
        {categories.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setSelectedCategory(cat.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
              selectedCategory === cat.key
                ? 'bg-sky-600 text-slate-900 border-sky-600 shadow-md font-bold'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Hearing Schedule View */}
      {selectedCategory === 'Hearings' ? (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
              <Scale className="w-4 h-4 text-sky-600" />
              <span>Official Jury Hearing Schedule</span>
            </div>
            <span className="text-xs font-mono text-slate-500 font-bold">
              {protests.length} {protests.length === 1 ? 'case' : 'cases'} filed
            </span>
          </div>

          {protests.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 shadow-sm">
              <Scale className="w-12 h-12 mx-auto text-slate-400 mb-3" />
              <p className="font-semibold text-slate-800 text-sm">No Protest Hearings Scheduled</p>
              <p className="text-xs text-slate-500 mt-1">
                As soon as the jury schedules hearing times or rooms, they will appear here for all competitors.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {protests.map((p) => {
                const isScheduled = p.status === 'scheduled';
                const isDecided = p.status === 'decided';
                const isDismissed = p.status === 'dismissed';

                return (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-slate-100 text-slate-800 border border-slate-200">
                          Wettfahrt {p.raceNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          Fall-ID: {p.id.slice(-6).toUpperCase()}
                        </span>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5 ${
                          isScheduled
                            ? 'bg-sky-100 text-sky-800 border border-sky-300 animate-pulse'
                            : isDecided
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : isDismissed
                            ? 'bg-slate-100 text-slate-700 border border-slate-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}
                      >
                        {isScheduled && <Clock className="w-3.5 h-3.5" />}
                        {isDecided && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {isDismissed && <XCircle className="w-3.5 h-3.5" />}
                        <span>
                          {isScheduled
                            ? 'Hearing Scheduled'
                            : isDecided
                            ? 'Entschieden'
                            : isDismissed
                            ? 'Abgewiesen'
                            : 'Eingereicht / In Terminierung'}
                        </span>
                      </span>
                    </div>

                    {/* Parties info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <div>
                        <span className="text-slate-500 font-bold block mb-0.5">Protestor:</span>
                        <span className="font-bold text-slate-900">{p.initiatorTeamName}</span>
                        {p.initiatorSailNo && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-white text-slate-700 font-mono text-[11px] border border-slate-200">
                            {p.initiatorSailNo}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block mb-0.5">Gegner (Protestee):</span>
                        <span className="font-bold text-slate-900">
                          {p.protestedTeamName || 'Unbekannt / Wettfahrtleitung'}
                        </span>
                        {p.protestedSailNo && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-white text-slate-700 font-mono text-[11px] border border-slate-200">
                            {p.protestedSailNo}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rule & Incident */}
                    <div className="text-xs space-y-1">
                      <div>
                        <span className="text-slate-500 font-bold">Betroffene Regel: </span>
                        <span className="font-semibold text-slate-900">{p.ruleViolated}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold">Beschreibung: </span>
                        <span className="text-slate-700">{p.description}</span>
                      </div>
                    </div>

                    {/* Scheduled Time & Room */}
                    {(p.hearingTime || p.hearingLocation) && (
                      <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center space-x-2 text-sky-900 font-bold">
                          <Calendar className="w-4 h-4 text-sky-600" />
                          <span>Verhandlungszeit:</span>
                          <span className="font-mono text-sm text-sky-950 font-black">
                            {p.hearingTime || 'Wird bekanntgegeben'}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 text-sky-900 font-bold">
                          <MapPin className="w-4 h-4 text-sky-600" />
                          <span>Ort / Raum:</span>
                          <span className="font-semibold text-sky-950">
                            {p.hearingLocation || 'Race Office / Jury Room'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Decision if any */}
                    {p.decision && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900">
                        <div className="font-black flex items-center space-x-1.5 mb-1 text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Jury-Entscheidung:</span>
                        </div>
                        <p className="font-medium text-emerald-950">{p.decision}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Document List */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.length === 0 ? (
            <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
              <FileText className="w-12 h-12 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-slate-700">No documents in this category</p>
              <p className="text-xs text-slate-500 mt-1">New Race Committee notices will appear here in real time.</p>
            </div>
          ) : (
            filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-white border border-slate-200 hover:border-sky-300 hover:shadow-md rounded-2xl p-5 shadow-sm flex flex-col justify-between group transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${getCategoryBadge(doc.category)}`}>
                      {doc.category}
                    </span>
                    <div className="flex items-center space-x-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(doc.publishedAt).toLocaleDateString('en-GB')} &bull; {formatTime(doc.publishedAt)}</span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition-colors mb-2">
                    {doc.title}
                  </h3>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-3 text-xs">
                  <span className="text-slate-500 font-mono">
                    {doc.fileType}
                  </span>
                  {doc.fileUrl && doc.fileUrl !== '#' ? (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 hover:text-sky-800 font-semibold transition-colors border border-sky-200"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Link</span>
                    </a>
                  ) : (
                    <span className="text-slate-600 text-[11px] italic">No link attached</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Document Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center space-x-2 mb-5">
              <div className="w-8 h-8 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-600">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Post New Notice / Document</h3>
            </div>
            <form onSubmit={handleAddDocument} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SI Amendment #2 – Course Change"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                  <LinkIcon className="w-3 h-3 text-sky-600" />
                  <span>Document URL / Link (optional)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/... or any URL"
                  value={documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
                />
                <p className="text-[10px] text-slate-500 mt-1">Paste any Google Drive, Dropbox, or web link</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomCategory(!isCustomCategory)}
                    className="text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:underline"
                  >
                    {isCustomCategory ? 'Standard-Auswahl' : '+ Neue Kategorie anlegen'}
                  </button>
                </div>
                {isCustomCategory ? (
                  <input
                    type="text"
                    required
                    placeholder="e.g. Safety Info, Crew List, Social Events"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-sky-400 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                ) : (
                  <select
                    value={category}
                    onChange={(e) => {
                      if (e.target.value === '__NEW__') {
                        setIsCustomCategory(true);
                      } else {
                        setCategory(e.target.value);
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
                  >
                    <option value="Notice">General Notice (RC)</option>
                    <option value="NOR">Notice of Race (NOR)</option>
                    <option value="SI">Sailing Instructions (SI)</option>
                    <option value="Course Info">Course & Mark Info</option>
                    <option value="Jury Dec">Jury Decision / Protest</option>
                    <option value="Amendments">SI Amendment</option>
                    <option value="__NEW__">+ Neue eigene Kategorie anlegen...</option>
                  </select>
                )}
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-slate-900 shadow-md shadow-sky-600/20 transition-all"
                >
                  {isSubmitting ? 'Publishing...' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

