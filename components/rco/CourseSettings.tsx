'use client';

import React, { useState, useEffect } from 'react';
import { Wind, Compass, Flag } from 'lucide-react';
import { Regatta } from '@/lib/types';
import { regattaService } from '@/lib/supabase/service';

interface CourseSettingsProps {
  regatta: Regatta;
  selectedClass?: string;
  onUpdate: () => void;
}

export default function CourseSettings({ regatta, selectedClass = 'all', onUpdate }: CourseSettingsProps) {
  const isClassSpecific = Boolean(selectedClass && selectedClass !== 'all');
  const classObj = isClassSpecific ? regatta.classes?.find((c) => c.name === selectedClass) : undefined;
  const initialCourse = isClassSpecific ? classObj?.courseSettings : regatta;

  const [courseType, setCourseType] = useState<string>(initialCourse?.courseType || '');
  const [courseLengthNm, setCourseLengthNm] = useState<string>(
    initialCourse?.courseLengthNm !== undefined && initialCourse?.courseLengthNm !== null
      ? String(initialCourse.courseLengthNm)
      : ''
  );
  const [laps, setLaps] = useState<string>(
    initialCourse?.laps !== undefined && initialCourse?.laps !== null ? String(initialCourse.laps) : ''
  );
  const [gateType, setGateType] = useState<string>(initialCourse?.gateType || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const cls = isClassSpecific ? regatta.classes?.find((c) => c.name === selectedClass) : undefined;
    const cfg = isClassSpecific ? cls?.courseSettings : regatta;
    setCourseType(cfg?.courseType || '');
    setCourseLengthNm(
      cfg?.courseLengthNm !== undefined && cfg?.courseLengthNm !== null ? String(cfg.courseLengthNm) : ''
    );
    setLaps(cfg?.laps !== undefined && cfg?.laps !== null ? String(cfg.laps) : '');
    setGateType(cfg?.gateType || '');
  }, [selectedClass, regatta?.id]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const parsedLength = parseFloat(courseLengthNm);
      const parsedLaps = parseInt(laps, 10);
      const newCourseSettings = {
        courseType: courseType ? (courseType as any) : undefined,
        courseLengthNm: !isNaN(parsedLength) && parsedLength > 0 ? parsedLength : undefined,
        laps: !isNaN(parsedLaps) && parsedLaps > 0 ? parsedLaps : undefined,
        gateType: gateType ? (gateType as any) : undefined,
      };

      if (isClassSpecific && regatta.classes && regatta.classes.length > 0) {
        const updatedClasses = regatta.classes.map((c) =>
          c.name === selectedClass ? { ...c, courseSettings: newCourseSettings } : c
        );
        const isSingleClass = updatedClasses.length === 1;
        await regattaService.updateRegatta(regatta.id, {
          classes: updatedClasses,
          ...(isSingleClass ? newCourseSettings : {}),
          currentRaceInfo: {
            ...(regatta.currentRaceInfo || { activeRaceNumber: 1, totalRacesPlanned: 5 }),
            classes: updatedClasses,
            courseConfigured: true,
          },
        });
      } else {
        await regattaService.updateRegatta(regatta.id, {
          ...newCourseSettings,
          currentRaceInfo: {
            ...(regatta.currentRaceInfo || { activeRaceNumber: 1, totalRacesPlanned: 5 }),
            courseConfigured: true,
          },
        });
      }
      onUpdate();
    } catch (err) {
      console.error('Failed to save course settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const courseTypeOptions = [
    { value: 'windward_leeward', label: 'Windward-Leeward', desc: 'Two legs: upwind & downwind' },
    { value: 'triangle', label: 'Triangle', desc: 'Three equal legs: reach, run, reach' },
    { value: 'trapezoid', label: 'Trapezoid', desc: 'Four legs: beat, reach, run, reach' },
    { value: 'coastal', label: 'Coastal', desc: 'Long-distance with multiple marks' },
  ];

  const gateTypeOptions = [
    { value: 'single', label: 'Single Mark', desc: 'Finish at single mark' },
    { value: 'gate', label: 'Finish Gate', desc: 'Pass between two marks' },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6 text-slate-900">
      
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
          <Compass className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-950 flex items-center space-x-2">
            <span>Course Configuration</span>
            {isClassSpecific && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-sky-100 text-sky-800 border border-sky-200">
                {selectedClass}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500">Set up course layout, length, and finish gate (defaults to n/a)</p>
        </div>
      </div>

      {/* Course Type Selection */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          Course Layout Type
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {courseTypeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCourseType(option.value)}
              className={`p-3 rounded-2xl border-2 transition-all text-left ${
                courseType === option.value
                  ? 'bg-sky-50 border-sky-500 shadow-md'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="font-bold text-sm text-slate-900">{option.label}</div>
              <div className="text-xs text-slate-500 mt-0.5">{option.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Course Length & Laps */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Course Length per Leg (nautical miles)
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="10"
              placeholder="n/a"
              value={courseLengthNm}
              onChange={(e) => setCourseLengthNm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:border-sky-500"
            />
            <span className="text-xs font-semibold text-slate-600 min-w-fit">NM</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Typical: 0.6–1.0 NM</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Number of Laps
          </label>
          <input
            type="number"
            min="1"
            max="10"
            placeholder="n/a"
            value={laps}
            onChange={(e) => setLaps(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:border-sky-500"
          />
          <p className="text-[10px] text-slate-500 mt-1">Typical: 2–3 laps (leer = n/a)</p>
        </div>
      </div>

      {/* Finish Gate Type */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          Finish Line Configuration
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {gateTypeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setGateType(option.value)}
              className={`p-3 rounded-2xl border-2 transition-all text-left ${
                gateType === option.value
                  ? 'bg-emerald-50 border-emerald-500 shadow-md'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="font-bold text-sm text-slate-900">{option.label}</div>
              <div className="text-xs text-slate-500 mt-0.5">{option.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Info & Save */}
      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="text-xs text-slate-500 flex items-center space-x-1.5">
          <Flag className="w-3.5 h-3.5" />
          <span>Course changes apply immediately</span>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 font-bold text-xs shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
