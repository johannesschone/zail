'use client';

import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Link as LinkIcon,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileCheck,
  ShieldAlert,
  File
} from 'lucide-react';
import { RegattaDocument } from '@/lib/types';
import { regattaService } from '@/lib/supabase/service';
import { formatTime } from '@/lib/utils';

interface DocumentDeskProps {
  regattaId: string;
  documents: RegattaDocument[];
  onDocumentsUpdated: () => void;
}

export default function DocumentDesk({
  regattaId,
  documents,
  onDocumentsUpdated,
}: DocumentDeskProps) {
  const [uploadMode, setUploadMode] = useState<'upload' | 'link'>('upload');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('SI');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState('');
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const categories: { key: RegattaDocument['category']; label: string; desc: string; badge: string }[] = [
    { key: 'NOR', label: 'Notice of Race (NOR)', desc: 'Ausschreibung der Regatta', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
    { key: 'SI', label: 'Sailing Instructions (SI)', desc: 'Segelanweisungen & Segelregeln', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
    { key: 'Course Info', label: 'Course & Area Chart', desc: 'Bahndiagramme, Tonnen-Koordinaten', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    { key: 'Jury Dec', label: 'Jury Decision & Protest', desc: 'Jury rulings, protest decisions', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
    { key: 'Notice', label: 'Official RC Notice / Amendment', desc: 'Official notice / rule amendment', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSizeKb(Math.round(file.size / 1024));
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const targetUrl = uploadMode === 'upload' ? fileDataUrl || '#' : linkUrl.trim() || '#';
    if (uploadMode === 'link' && !linkUrl.trim()) return;
    if (uploadMode === 'upload' && !fileName) return;

    setIsSubmitting(true);
    try {
      const finalCategory = (isCustomCategory ? customCategory.trim() : category) || 'Notice';
      await regattaService.addDocument(regattaId, {
        title: title.trim(),
        category: finalCategory,
        fileUrl: targetUrl,
        fileType: uploadMode === 'upload' ? (fileName.split('.').pop()?.toUpperCase() || 'FILE') : 'Link',
        fileSizeKb: fileSizeKb || (uploadMode === 'link' ? 0 : 45),
      });

      setTitle('');
      setLinkUrl('');
      setFileName('');
      setFileDataUrl('');
      setFileSizeKb(0);
      setIsCustomCategory(false);
      setCustomCategory('');
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
      onDocumentsUpdated();
    } catch (err) {
      console.error('Failed to publish document:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (docId: string, docTitle: string) => {
    if (confirm(`Are you sure you want to delete "${docTitle}"?`)) {
      await regattaService.deleteDocument(docId);
      onDocumentsUpdated();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Official Notice Board (ONB) &amp; Dokumente</h2>
            <p className="text-xs text-slate-500 font-medium">
              Upload official documents (Notice of Race, Sailing Instructions, Course Diagrams) or add links. All competitors and spectators see them live on the Notice Board.
            </p>
          </div>
        </div>

        {showSuccessToast && (
          <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Document published!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Link Form (Left side) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Plus className="w-4 h-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Neues Dokument / Bekanntmachung einstellen
            </h3>
          </div>

          <form onSubmit={handlePublish} className="space-y-4">
            {/* Mode Selector: Upload File vs Paste Link */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Bereitstellungsart *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUploadMode('upload')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all ${
                    uploadMode === 'upload'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Datei hochladen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('link')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all ${
                    uploadMode === 'link'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Insert Link / URL</span>
                </button>
              </div>
            </div>

            {/* Document Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Dokument-Titel *
              </label>
              <input
                type="text"
                required
                placeholder="z.B. Segelanweisung (SI) v1.2 oder Bahnkarte Revier Nord"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Category / Where it is shown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Dokument-Typ / Kategorie *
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
                <div className="space-y-1.5">
                  <input
                    type="text"
                    required
                    placeholder="z.B. Sicherheit, Crew-Liste, Parkordnung, Event..."
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-sky-400 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <p className="text-[10px] text-slate-500">
                    Shown on the Notice Board as its own tab for sailors.
                  </p>
                </div>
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
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                >
                  {categories.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label} ({c.desc})
                    </option>
                  ))}
                  <option value="__NEW__">+ Neue eigene Kategorie anlegen...</option>
                </select>
              )}
            </div>

            {/* File Upload Slot or Link Input */}
            {uploadMode === 'upload' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select File (PDF, Image, etc.) *
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 text-center hover:border-sky-500 transition-colors bg-slate-50/50">
                  <input
                    type="file"
                    id="rco-file-upload"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="rco-file-upload" className="cursor-pointer space-y-2 block">
                    <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
                      <Upload className="w-5 h-5" />
                    </div>
                    {fileName ? (
                      <div>
                        <span className="text-xs font-bold text-slate-900 block truncate max-w-xs mx-auto">
                          {fileName}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{fileSizeKb} KB</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-xs font-bold text-sky-600 hover:text-sky-700 block">
                          Click here to select
                        </span>
                        <span className="text-[10px] text-slate-400">PDF, JPG, PNG, DOCX</span>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Web-Link / Cloud-URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://drive.google.com/... oder beliebiger Link"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Insert Google Drive, Dropbox, club website, or cloud link.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || (uploadMode === 'upload' && !fileName) || (uploadMode === 'link' && !linkUrl)}
              className="w-full py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-40"
            >
              <Upload className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing...' : 'Publish Document to Notice Board'}</span>
            </button>
          </form>
        </div>

        {/* List of Published Documents (Right side) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Published Documents ({documents.length})
            </h3>
            <span className="text-xs text-slate-500">Live on the public regatta page</span>
          </div>

          {documents.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <File className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">Noch keine Dokumente eingestellt.</p>
              <p className="text-[11px] text-slate-400">
                Use the form on the left to provide NOR, SI, or course diagrams for sailors.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.map((doc) => {
                const catInfo = categories.find((c) => c.key === doc.category);
                return (
                  <div key={doc.id} className="py-3 flex items-center justify-between gap-3 group">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-sky-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${catInfo?.badge || 'bg-slate-100 text-slate-700'}`}>
                            {doc.category}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">{formatTime(doc.publishedAt)}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">
                          {doc.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      {doc.fileUrl && doc.fileUrl !== '#' && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold flex items-center space-x-1 border border-sky-200 transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(doc.id, doc.title)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                        title="Delete document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
