import { type ChangeEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { parseSyllabusApi, searchPlaylistsApi } from '../lib/api';
import {
  BRANCH_OPTIONS,
  LANGUAGE_OPTIONS,
  SEMESTER_OPTIONS,
  YEAR_OPTIONS,
  type ParsedSubject,
  type PlaylistSummary,
  type UserProfile,
  getSubjectFallbackThumb,
} from '../types';

const SAMPLE_SYLLABUS = `CS401 - Database Management Systems
Unit 1: Introduction to DBMS, 3-schema architecture, Data Independence, ER Model, Keys.
Unit 2: Relational Model, Relational Algebra, SQL DDL/DML, Joins and Nested Queries.
Unit 3: Functional Dependencies, Normalization (1NF, 2NF, 3NF, BCNF), Lossless Decomposition.
Unit 4: Transactions, ACID Properties, Serializability, Concurrency Control, 2PL.
Unit 5: File Organization, Indexing, B-Tree and B+ Tree, Log-Based Recovery.

CS402 - Operating Systems
Unit 1: OS Architecture, System Calls, User vs Kernel Mode.
Unit 2: Processes, Threads, PCB, CPU Scheduling (FCFS, SJF, Round Robin, Priority).
Unit 3: Process Synchronization, Critical Section, Semaphores, Deadlocks & Banker's Algorithm.
Unit 4: Memory Management, Paging, Segmentation, Virtual Memory, Page Replacement.
Unit 5: File Systems, Directory Structures, Disk Scheduling Algorithms.

CS403 - Computer Networks
Unit 1: OSI Reference Model, TCP/IP Suite, Network Topologies.
Unit 2: Data Link Layer, Error Detection (CRC), Flow Control, Stop & Wait, CSMA/CD.
Unit 3: IPv4 Addressing, CIDR, Subnetting, Routing Protocols (Distance Vector, Link State).
Unit 4: Transport Layer, TCP 3-Way Handshake, Congestion Control, UDP.
Unit 5: Application Layer Protocols: DNS, HTTP, SMTP, DHCP.

CS404 - Data Structures & Algorithms
Unit 1: Time & Space Complexity, Asymptotic Notations, Master Theorem, Arrays.
Unit 2: Searching & Sorting, Merge Sort, Quick Sort, Linked Lists.
Unit 3: Stacks, Queues, Greedy Algorithms, MST (Prim, Kruskal), Dijkstra.
Unit 4: Trees, Binary Search Trees, Dynamic Programming, Knapsack, LCS.
Unit 5: Graphs, BFS, DFS, Backtracking, NP-Complete Foundations.`;

interface OnboardingViewProps {
  initialProfile?: UserProfile | null;
  userDisplayName: string;
  userEmail: string;
  isEditingProfile?: boolean;
  onCancel?: () => void;
  onComplete: (
    profileData: {
      displayName: string;
      branch: string;
      year: '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
      semester: 'Sem 1' | 'Sem 2';
      languages: string[];
      examDate: string;
    },
    subjectsToCreate: Array<{
      subject: ParsedSubject;
      playlist: PlaylistSummary;
    }>
  ) => Promise<void>;
}

export function OnboardingView({
  initialProfile,
  userDisplayName,
  userEmail,
  isEditingProfile = false,
  onCancel,
  onComplete,
}: OnboardingViewProps) {
  const isPresetBranch = BRANCH_OPTIONS.some(
    (b) => b !== 'Custom' && b === initialProfile?.branch
  );

  const [step, setStep] = useState<'academic' | 'syllabus' | 'review'>('academic');
  const [displayName, setDisplayName] = useState(
    initialProfile?.displayName || userDisplayName || userEmail.split('@')[0] || 'Student'
  );
  const [selectedBranch, setSelectedBranch] = useState<string>(
    initialProfile?.branch
      ? isPresetBranch
        ? initialProfile.branch
        : 'Custom'
      : 'CSE'
  );
  const [customBranch, setCustomBranch] = useState(
    initialProfile?.branch && !isPresetBranch ? initialProfile.branch : ''
  );
  const [year, setYear] = useState<'1st Year' | '2nd Year' | '3rd Year' | '4th Year'>(
    initialProfile?.year || '2nd Year'
  );
  const [semester, setSemester] = useState<'Sem 1' | 'Sem 2'>(
    initialProfile?.semester || 'Sem 2'
  );
  const [languages, setLanguages] = useState<string[]>(
    initialProfile?.languages?.length ? initialProfile.languages : ['English']
  );
  const [examDate, setExamDate] = useState(initialProfile?.examDate || '');

  const [syllabusText, setSyllabusText] = useState('');
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    mimeType: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';
    base64: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [parsedSubjects, setParsedSubjects] = useState<ParsedSubject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [building, setBuilding] = useState(false);
  const [buildStatus, setBuildStatus] = useState('');
  const [error, setError] = useState('');

  const resolvedBranch =
    selectedBranch === 'Custom' ? customBranch.trim() || 'Custom' : selectedBranch;

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) => {
      if (prev.includes(lang)) {
        if (prev.length === 1) return prev;
        return prev.filter((l) => l !== lang);
      }
      if (prev.length >= 6) return prev;
      return [...prev, lang];
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please upload a PDF, PNG, JPG, or WebP syllabus file.');
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      setError('File size must be under 9 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setFileInfo({
        name: file.name,
        mimeType: file.type as 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp',
        base64,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleParseSyllabus = async () => {
    setError('');
    if (!fileInfo && syllabusText.trim().length < 10) {
      setError('Upload a syllabus PDF/image, paste your syllabus text, or load the sample syllabus.');
      return;
    }
    setParsing(true);
    try {
      const subjects = await parseSyllabusApi({
        text: syllabusText.trim() || undefined,
        fileBase64: fileInfo?.base64,
        fileMimeType: fileInfo?.mimeType,
        branch: resolvedBranch,
        year,
        semester,
      });
      if (subjects.length === 0) {
        setError('No subjects were detected. Try pasting clearer syllabus text or adding subjects manually.');
        return;
      }
      setParsedSubjects(subjects);
      setStep('review');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse syllabus.');
    } finally {
      setParsing(false);
    }
  };

  const handleSaveProfileOnly = async () => {
    setBuilding(true);
    setError('');
    try {
      await onComplete(
        {
          displayName: displayName.trim() || 'Student',
          branch: resolvedBranch,
          year,
          semester,
          languages,
          examDate,
        },
        []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setBuilding(false);
    }
  };

  const handleAddManualSubject = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    setParsedSubjects((prev) => [
      ...prev,
      {
        name: trimmed,
        code: '',
        units: [{ unitNumber: 1, title: 'Core Fundamentals', topics: [trimmed] }],
      },
    ]);
    setNewSubjectName('');
  };

  const handleConfirmBuild = async () => {
    setError('');
    if (parsedSubjects.length === 0) {
      setError('Please keep at least one subject to build your learning hub.');
      return;
    }

    setBuilding(true);
    try {
      const primaryLang = languages[0] || 'English';
      const paired: Array<{ subject: ParsedSubject; playlist: PlaylistSummary }> = [];

      for (let i = 0; i < parsedSubjects.length; i++) {
        const subject = parsedSubjects[i];
        setBuildStatus(`Finding YouTube playlist for ${subject.name} (${i + 1}/${parsedSubjects.length})…`);
        try {
          const searchRes = await searchPlaylistsApi(subject.name, primaryLang);
          const pick = searchRes.playlists[0];
          if (pick) {
            paired.push({ subject, playlist: pick });
            continue;
          }
        } catch {
          // fall back to generic curated entry
        }
        paired.push({
          subject,
          playlist: {
            playlistId: 'PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y',
            title: `${subject.name} Complete Playlist`,
            channelTitle: 'Gate Smashers',
            language: primaryLang,
            thumbnailUrl: getSubjectFallbackThumb(subject.name),
            videoCount: 14,
            source: 'curated',
          },
        });
      }

      setBuildStatus('Saving your personalized learning hub…');
      await onComplete(
        {
          displayName: displayName.trim() || 'Student',
          branch: resolvedBranch,
          year,
          semester,
          languages,
          examDate,
        },
        paired
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build your dashboard.');
      setBuilding(false);
      setBuildStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditingProfile ? 'Edit academic profile' : 'Set up your SyllabYT hub'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {isEditingProfile
                ? 'Update your branch, semester, languages, exam target, or import a new syllabus.'
                : 'Tell us your branch, preferred languages, and share your syllabus to organize playlists.'}
            </p>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          )}
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 mb-8">
          {[
            { id: 'academic', label: '1. Academics & Languages' },
            { id: 'syllabus', label: '2. Syllabus Input' },
            { id: 'review', label: '3. Review & Launch' },
          ].map((item) => {
            const active = step === item.id;
            const order = ['academic', 'syllabus', 'review'];
            const done = order.indexOf(step) > order.indexOf(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'review' && parsedSubjects.length === 0) return;
                  setStep(item.id as 'academic' | 'syllabus' | 'review');
                }}
                className={`text-left px-4 py-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : done
                    ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    : 'border-slate-200 dark:border-slate-800 bg-transparent text-slate-500 dark:text-slate-500'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
          {step === 'academic' && (
            <div className="space-y-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="onboard-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Display Name
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="onboard-exam" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Exam Date (optional)
                  </label>
                  <input
                    id="onboard-exam"
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Branch
                </div>
                <div className="flex flex-wrap gap-2">
                  {BRANCH_OPTIONS.map((branch) => {
                    const active = selectedBranch === branch;
                    return (
                      <button
                        key={branch}
                        type="button"
                        onClick={() => setSelectedBranch(branch)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {branch}
                      </button>
                    );
                  })}
                </div>
                {selectedBranch === 'Custom' && (
                  <input
                    type="text"
                    maxLength={60}
                    value={customBranch}
                    onChange={(e) => setCustomBranch(e.target.value)}
                    placeholder="Enter your branch (e.g. CSE - Cloud Computing)"
                    className="mt-3 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Year
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {YEAR_OPTIONS.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setYear(y)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          year === y
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Semester
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {SEMESTER_OPTIONS.map((sem) => (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSemester(sem)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          semester === sem
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {sem}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Preferred Understanding Languages
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {languages.length} selected (first used as default search)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                {isEditingProfile ? (
                  <button
                    type="button"
                    disabled={building}
                    onClick={handleSaveProfileOnly}
                    className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {building ? 'Saving…' : 'Save Profile Changes'}
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Editable anytime in your profile settings
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setStep('syllabus')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
                >
                  {isEditingProfile ? 'Import Another Syllabus' : 'Next: Add Syllabus'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 'syllabus' && (
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Upload syllabus PDF or photo
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSyllabusText(SAMPLE_SYLLABUS);
                      setFileInfo(null);
                      setError('');
                    }}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                  >
                    Load sample 4-subject CSE syllabus
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-6 text-center transition-colors bg-slate-50/70 dark:bg-slate-950/50"
                >
                  {fileInfo ? (
                    <div className="flex items-center justify-center gap-3 text-sm text-indigo-700 dark:text-indigo-300">
                      <FileText className="w-5 h-5 shrink-0" />
                      <span className="font-medium truncate max-w-sm">{fileInfo.name}</span>
                      <span className="text-xs text-slate-500">(click to change)</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        Choose PDF, PNG, JPG, or WebP file
                      </span>
                      <span className="text-xs">Up to 9 MB · Parsed securely on our server</span>
                    </div>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-xs text-slate-500 dark:text-slate-400">or paste syllabus text</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <div>
                <textarea
                  rows={8}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  placeholder="Paste your subjects and unit-wise topics here…"
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 syllabyt-scroll leading-relaxed"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep('academic')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                <button
                  type="button"
                  disabled={parsing}
                  onClick={handleParseSyllabus}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {parsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Extracting subjects…
                    </>
                  ) : (
                    <>
                      Extract Subjects &amp; Units
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Review extracted subjects ({parsedSubjects.length})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Verify names, remove extras, or add a missing subject. Each subject will be paired with a top YouTube playlist in {languages[0] || 'English'}.
                </p>
              </div>

              <div className="space-y-3">
                {parsedSubjects.map((sub, idx) => (
                  <div
                    key={`${sub.name}-${idx}`}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-950/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={sub.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setParsedSubjects((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                            );
                          }}
                          className="w-full font-display font-semibold text-sm bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-1 -ml-1"
                        />
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {sub.code ? `${sub.code} · ` : ''}
                          {sub.units.length} units extracted
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setParsedSubjects((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${sub.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {sub.units.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1.5">
                        {sub.units.slice(0, 6).map((u) => (
                          <div key={`${u.unitNumber}-${u.title}`} className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              Unit {u.unitNumber}:
                            </span>{' '}
                            {u.title}
                            {u.topics?.length ? (
                              <span className="text-slate-500 dark:text-slate-500">
                                {' '}— {u.topics.slice(0, 4).join(', ')}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Add subject manually */}
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={100}
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualSubject();
                    }
                  }}
                  placeholder="Add another subject (e.g. Theory of Computation)"
                  className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddManualSubject}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              {buildStatus && (
                <p className="text-xs text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  {buildStatus}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={building}
                  onClick={() => setStep('syllabus')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                <button
                  type="button"
                  disabled={building || parsedSubjects.length === 0}
                  onClick={handleConfirmBuild}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {building ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Building Hub…
                    </>
                  ) : (
                    <>
                      Generate My Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
