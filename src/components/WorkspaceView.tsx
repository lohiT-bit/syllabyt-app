import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Loader2,
  NotebookPen,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  fetchPlaylistVideosApi,
  generateQuizApi,
  summarizeTopicApi,
} from '../lib/api';
import {
  fetchVideoNote,
  fetchVideoSummary,
  saveVideoNote,
  saveVideoSummary,
} from '../lib/firestoreService';
import {
  type PlaylistVideo,
  type QuizQuestion,
  type StudySummary,
  type SubjectDoc,
  getEmbedUrl,
} from '../types';
import { ThemeToggle } from './ThemeToggle';

interface WorkspaceViewProps {
  uid: string;
  subject: SubjectDoc;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBack: () => void;
  onChangePlaylist: (subject: SubjectDoc) => void;
  onToggleWatched: (subject: SubjectDoc, videoId: string, totalVideos: number, lastVideoId: string) => Promise<void>;
}

export function WorkspaceView({
  uid,
  subject,
  theme,
  onToggleTheme,
  onBack,
  onChangePlaylist,
  onToggleWatched,
}: WorkspaceViewProps) {
  const [videos, setVideos] = useState<PlaylistVideo[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [videoError, setVideoError] = useState('');

  const [activeVideoId, setActiveVideoId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'watched' | 'unwatched'>('all');
  const [activeTab, setActiveTab] = useState<'notes' | 'assistant' | 'syllabus'>('notes');

  // Personal notes state (debounced Firestore auto-save)
  const [noteContent, setNoteContent] = useState('');
  const [noteStatus, setNoteStatus] = useState<'idle' | 'loading' | 'saving' | 'saved' | 'error'>('idle');
  const noteExistsRef = useRef(false);
  const noteDirtyRef = useRef(false);
  const noteSaveTimerRef = useRef<number | null>(null);
  const latestNoteRef = useRef('');

  // AI Study Assistant state
  const [summary, setSummary] = useState<StudySummary | null>(null);
  const [summaryExists, setSummaryExists] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Load playlist items
  useEffect(() => {
    let cancelled = false;
    setLoadingVideos(true);
    setVideoError('');
    fetchPlaylistVideosApi(subject.playlistId, subject.name)
      .then((res) => {
        if (cancelled) return;
        setVideos(res.videos);
        const preferred =
          res.videos.find((v) => v.videoId === subject.lastVideoId) ||
          res.videos.find((v) => !subject.watchedVideoIds.includes(v.videoId)) ||
          res.videos[0];
        if (preferred) {
          setActiveVideoId(preferred.videoId);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setVideoError(err instanceof Error ? err.message : 'Unable to load playlist videos.');
      })
      .finally(() => {
        if (!cancelled) setLoadingVideos(false);
      });

    return () => {
      cancelled = true;
    };
  }, [subject.playlistId, subject.name]);

  const activeVideoIndex = useMemo(
    () => videos.findIndex((v) => v.videoId === activeVideoId),
    [videos, activeVideoId]
  );
  const activeVideo = activeVideoIndex >= 0 ? videos[activeVideoIndex] : videos[0];

  const watchedSet = useMemo(() => new Set(subject.watchedVideoIds), [subject.watchedVideoIds]);
  const isCurrentWatched = activeVideo ? watchedSet.has(activeVideo.videoId) : false;

  const matchedUnit = useMemo(() => {
    if (!activeVideo) return subject.units[0];
    if (activeVideo.unitHint) {
      const m = /unit\s*(\d+)/i.exec(activeVideo.unitHint);
      if (m) {
        const unitNum = Number(m[1]);
        const found = subject.units.find((u) => u.unitNumber === unitNum);
        if (found) return found;
      }
    }
    return subject.units[0];
  }, [activeVideo, subject.units]);

  // Load note & cached AI summary when switching videos
  useEffect(() => {
    if (!activeVideo) return;
    let cancelled = false;
    noteDirtyRef.current = false;
    if (noteSaveTimerRef.current) {
      window.clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
    }

    setNoteStatus('loading');
    setSummaryError('');
    setQuiz([]);
    setAnswers({});
    setQuizSubmitted(false);

    fetchVideoNote(uid, subject.id, activeVideo.videoId)
      .then((res) => {
        if (cancelled) return;
        setNoteContent(res.content);
        latestNoteRef.current = res.content;
        noteExistsRef.current = res.exists;
        setNoteStatus('idle');
      })
      .catch(() => {
        if (!cancelled) setNoteStatus('error');
      });

    fetchVideoSummary(uid, subject.id, activeVideo.videoId)
      .then((res) => {
        if (cancelled) return;
        setSummary(res.summary);
        setSummaryExists(res.exists);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, subject.id, activeVideo?.videoId]);

  const flushNoteSave = async (targetVideo: PlaylistVideo | undefined, textToSave: string) => {
    if (!targetVideo || !noteDirtyRef.current) return;
    noteDirtyRef.current = false;
    setNoteStatus('saving');
    try {
      await saveVideoNote(
        uid,
        subject.id,
        targetVideo.videoId,
        targetVideo.title,
        textToSave,
        noteExistsRef.current
      );
      noteExistsRef.current = true;
      setNoteStatus('saved');
    } catch {
      noteDirtyRef.current = true;
      setNoteStatus('error');
    }
  };

  const handleNoteChange = (nextVal: string) => {
    setNoteContent(nextVal);
    latestNoteRef.current = nextVal;
    noteDirtyRef.current = true;
    setNoteStatus('saving');

    if (noteSaveTimerRef.current) {
      window.clearTimeout(noteSaveTimerRef.current);
    }
    const videoSnap = activeVideo;
    noteSaveTimerRef.current = window.setTimeout(() => {
      void flushNoteSave(videoSnap, latestNoteRef.current);
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (noteSaveTimerRef.current) {
        window.clearTimeout(noteSaveTimerRef.current);
      }
    };
  }, []);

  const handleSummarize = async () => {
    if (!activeVideo) return;
    setLoadingSummary(true);
    setSummaryError('');
    try {
      const next = await summarizeTopicApi({
        subjectName: subject.name,
        unitTitle: matchedUnit ? `Unit ${matchedUnit.unitNumber}: ${matchedUnit.title}` : undefined,
        videoTitle: activeVideo.title,
        topics: matchedUnit?.topics,
        language: subject.language,
      });
      setSummary(next);
      await saveVideoSummary(uid, subject.id, activeVideo.videoId, next, summaryExists).catch(() => undefined);
      setSummaryExists(true);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Unable to generate summary.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setLoadingQuiz(true);
    setQuizError('');
    setAnswers({});
    setQuizSubmitted(false);
    try {
      const questions = await generateQuizApi({
        subjectName: subject.name,
        unitTitle: matchedUnit ? `Unit ${matchedUnit.unitNumber}: ${matchedUnit.title}` : undefined,
        videoTitle: activeVideo?.title,
        topics: matchedUnit?.topics,
      });
      setQuiz(questions);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const filteredVideos = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return videos.filter((v) => {
      const watched = watchedSet.has(v.videoId);
      if (filterMode === 'watched' && !watched) return false;
      if (filterMode === 'unwatched' && watched) return false;
      if (q && !v.title.toLowerCase().includes(q) && !(v.unitHint || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [videos, watchedSet, filterMode, searchQuery]);

  const totalCount = Math.max(subject.totalVideos, videos.length);
  const completedCount = videos.length > 0
    ? videos.filter((v) => watchedSet.has(v.videoId)).length
    : subject.watchedVideoIds.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const quizScore = quizSubmitted
    ? quiz.reduce((acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0), 0)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Compact Workspace Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {subject.name}
              </h1>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                <span>{subject.channelTitle}</span>
                <span aria-hidden="true">·</span>
                <span>{subject.language}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{completedCount}/{totalCount} ({pct}%)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangePlaylist(subject)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Change Playlist
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Split-screen workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Main Panel: Player + Controls + Notes / AI Assistant */}
        <div className="lg:col-span-8 space-y-5">
          {/* Embedded YouTube Player */}
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800">
            {loadingVideos ? (
              <div className="w-full h-full flex items-center justify-center text-slate-400 gap-2 text-sm">
                <Loader2 className="w-5 h-5 animate-spin" />
                Loading playlist…
              </div>
            ) : videoError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-300">
                <p className="text-sm">{videoError}</p>
              </div>
            ) : activeVideo ? (
              <iframe
                key={activeVideo.videoId}
                src={getEmbedUrl(activeVideo.videoId, subject.playlistId)}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                Select a video from the playlist to start learning.
              </div>
            )}
          </div>

          {/* Active Video Title & Mark Watched Bar */}
          {activeVideo && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Lecture {activeVideoIndex + 1} of {videos.length}
                  {activeVideo.unitHint ? ` · ${activeVideo.unitHint}` : ''}
                  {` · ${activeVideo.duration}`}
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                  {activeVideo.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={activeVideoIndex <= 0}
                  onClick={() => setActiveVideoId(videos[activeVideoIndex - 1].videoId)}
                  aria-label="Previous video"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={activeVideoIndex < 0 || activeVideoIndex >= videos.length - 1}
                  onClick={() => setActiveVideoId(videos[activeVideoIndex + 1].videoId)}
                  aria-label="Next video"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleWatched(subject, activeVideo.videoId, totalCount, activeVideo.videoId)
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isCurrentWatched
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {isCurrentWatched ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Watched
                    </>
                  ) : (
                    <>
                      <Circle className="w-4 h-4" />
                      Mark as Watched
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Tabbed Workspace Deck: Notes | AI Study Assistant | Syllabus */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
              {[
                { id: 'notes', label: 'Personal Notes', icon: NotebookPen },
                { id: 'assistant', label: 'AI Study Assistant', icon: Sparkles },
                { id: 'syllabus', label: 'Syllabus Units', icon: BookOpen },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as 'notes' | 'assistant' | 'syllabus')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6">
              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Scratchpad for{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {activeVideo?.title || 'this lecture'}
                      </span>
                    </span>
                    <span className="whitespace-nowrap shrink-0">
                      {noteStatus === 'loading' && 'Loading…'}
                      {noteStatus === 'saving' && 'Saving…'}
                      {noteStatus === 'saved' && 'Saved'}
                      {noteStatus === 'error' && (
                        <span className="text-rose-600 dark:text-rose-400">Save failed</span>
                      )}
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    value={noteContent}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    onBlur={() => void flushNoteSave(activeVideo, latestNoteRef.current)}
                    placeholder="Jot down key definitions, timestamps, formulas, SQL queries, or exam reminders…"
                    className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed syllabyt-scroll"
                  />
                  <div className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                    Auto-saved per video · {noteContent.length} / 15,000 characters
                  </div>
                </div>
              )}

              {activeTab === 'assistant' && (
                <div className="space-y-8">
                  {/* Summarize Topic */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                          Exam-Oriented Summary
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Generate crisp short notes for the active video and syllabus unit.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loadingSummary || !activeVideo}
                        onClick={handleSummarize}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                      >
                        {loadingSummary && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {summary ? 'Regenerate Notes' : 'Summarize Topic'}
                      </button>
                    </div>

                    {summaryError && (
                      <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
                        {summaryError}
                      </p>
                    )}

                    {summary && (
                      <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-sm">
                        <h4 className="font-display font-semibold text-slate-900 dark:text-white">
                          {summary.title}
                        </h4>

                        <div>
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                            Key Takeaways
                          </div>
                          <ul className="space-y-1.5 list-disc pl-5 text-slate-700 dark:text-slate-300 leading-relaxed">
                            {summary.keyPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>

                        {summary.formulasOrConcepts.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                              Core Formulas &amp; Concepts
                            </div>
                            <ul className="space-y-1.5 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-800 dark:text-slate-200">
                              {summary.formulasOrConcepts.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {summary.examTips.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                              Exam Scoring Tips
                            </div>
                            <ul className="space-y-1 list-disc pl-5 text-slate-700 dark:text-slate-300">
                              {summary.examTips.map((tip, i) => (
                                <li key={i}>{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 leading-relaxed">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Quick Revision:
                          </span>{' '}
                          {summary.quickRevision}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Quiz */}
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                          Quick Practice Quiz
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          5-question MCQ check with instant scoring and explanations.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loadingQuiz}
                        onClick={handleGenerateQuiz}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors disabled:opacity-60 whitespace-nowrap"
                      >
                        {loadingQuiz && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {quiz.length > 0 ? 'New 5-Question Quiz' : 'Quick Quiz'}
                      </button>
                    </div>

                    {quizError && (
                      <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
                        {quizError}
                      </p>
                    )}

                    {quiz.length > 0 && (
                      <div className="space-y-5">
                        {quizSubmitted && (
                          <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900/70">
                            <div>
                              <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                Quiz Score
                              </div>
                              <div className="font-mono text-2xl font-bold text-indigo-900 dark:text-indigo-100 tabular-nums">
                                {quizScore} / {quiz.length}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAnswers({});
                                setQuizSubmitted(false);
                              }}
                              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                            >
                              Retry Same Quiz
                            </button>
                          </div>
                        )}

                        {quiz.map((q, qIdx) => {
                          const picked = answers[q.id];
                          return (
                            <div
                              key={q.id}
                              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3"
                            >
                              <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">
                                <span className="font-mono text-slate-500 mr-1.5 tabular-nums">
                                  {qIdx + 1}.
                                </span>
                                {q.question}
                              </p>
                              <div className="grid grid-cols-1 gap-2">
                                {q.options.map((opt, optIdx) => {
                                  const isSelected = picked === optIdx;
                                  const isCorrect = q.correctIndex === optIdx;
                                  let style =
                                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400';

                                  if (quizSubmitted) {
                                    if (isCorrect) {
                                      style =
                                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium';
                                    } else if (isSelected && !isCorrect) {
                                      style =
                                        'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                                    }
                                  } else if (isSelected) {
                                    style =
                                      'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 font-medium';
                                  }

                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      disabled={quizSubmitted}
                                      onClick={() =>
                                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                      }
                                      className={`text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors ${style}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {quizSubmitted && (
                                <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-800/70 leading-relaxed">
                                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    Explanation:
                                  </span>{' '}
                                  {q.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}

                        {!quizSubmitted && (
                          <button
                            type="button"
                            disabled={Object.keys(answers).length < quiz.length}
                            onClick={() => setQuizSubmitted(true)}
                            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-50"
                          >
                            Submit Answers ({Object.keys(answers).length}/{quiz.length})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'syllabus' && (
                <div className="space-y-4">
                  {subject.units.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No unit breakdown saved for this subject yet. You can import a full syllabus from Profile &amp; Syllabus.
                    </p>
                  ) : (
                    subject.units.map((unit) => (
                      <div
                        key={`${unit.unitNumber}-${unit.title}`}
                        className="pb-4 border-b border-slate-200 dark:border-slate-800 last:border-b-0 last:pb-0"
                      >
                        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          Unit {unit.unitNumber}: {unit.title}
                        </h3>
                        {unit.topics.length > 0 && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                            {unit.topics.join(' · ')}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel: Scrollable Playlist Tracker */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col max-h-[calc(100vh-6.5rem)] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Playlist Lectures
              </h2>
              <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 tabular-nums">
                {completedCount}/{totalCount} · {pct}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lectures or units…"
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Filter segmented control */}
            <div className="grid grid-cols-3 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-1">
              {(['all', 'watched', 'unwatched'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterMode(mode)}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                    filterMode === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto syllabyt-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
            {loadingVideos ? (
              <div className="p-4 space-y-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                ))}
              </div>
            ) : filteredVideos.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No lectures match your current filter.
              </div>
            ) : (
              filteredVideos.map((video) => {
                const isActive = video.videoId === activeVideo?.videoId;
                const isDone = watchedSet.has(video.videoId);
                return (
                  <div
                    key={video.id}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                      isActive
                        ? 'bg-indigo-50/75 dark:bg-indigo-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onToggleWatched(subject, video.videoId, totalCount, activeVideo?.videoId || video.videoId)
                      }
                      aria-label={isDone ? `Mark ${video.title} unwatched` : `Mark ${video.title} watched`}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveVideoId(video.videoId)}
                      className="flex-1 min-w-0 text-left focus-visible:outline-none"
                    >
                      <div
                        className={`text-xs leading-snug ${
                          isActive
                            ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                            : isDone
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'font-medium text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {video.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums font-mono">
                        <span>{video.duration}</span>
                        {video.unitHint && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{video.unitHint}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
