import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  User,
} from 'lucide-react';
import {
  type SubjectDoc,
  type UserProfile,
  getSubjectFallbackThumb,
} from '../types';
import { ThemeToggle } from './ThemeToggle';

interface DashboardViewProps {
  profile: UserProfile;
  subjects: SubjectDoc[];
  loading: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSubject: (subject: SubjectDoc) => void;
  onAddSubject: () => void;
  onChangePlaylist: (subject: SubjectDoc) => void;
  onDeleteSubject: (subject: SubjectDoc) => Promise<void>;
  onUpdateExamDate: (date: string) => Promise<void>;
  onEditProfile: () => void;
  onSignOut: () => Promise<void>;
}

export function DashboardView({
  profile,
  subjects,
  loading,
  theme,
  onToggleTheme,
  onOpenSubject,
  onAddSubject,
  onChangePlaylist,
  onDeleteSubject,
  onUpdateExamDate,
  onEditProfile,
  onSignOut,
}: DashboardViewProps) {
  const [editingExam, setEditingExam] = useState(false);
  const [examInput, setExamInput] = useState(profile.examDate || '');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalVideos = subjects.reduce((acc, s) => acc + Math.max(0, s.totalVideos), 0);
    const totalWatched = subjects.reduce(
      (acc, s) => acc + Math.min(Math.max(0, s.totalVideos), s.watchedVideoIds.length),
      0
    );
    const overallPct = totalVideos > 0 ? Math.round((totalWatched / totalVideos) * 100) : 0;
    const remaining = Math.max(0, totalVideos - totalWatched);

    let daysLeft: number | null = null;
    let videosPerDay: number | null = null;
    if (profile.examDate) {
      const target = new Date(`${profile.examDate}T00:00:00`);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (!Number.isNaN(diff)) {
        daysLeft = diff;
        if (diff > 0) {
          videosPerDay = remaining === 0 ? 0 : Math.ceil(remaining / diff);
        } else if (remaining > 0) {
          videosPerDay = remaining;
        }
      }
    }

    return { totalVideos, totalWatched, overallPct, remaining, daysLeft, videosPerDay };
  }, [subjects, profile.examDate]);

  const handleSaveExam = async () => {
    await onUpdateExamDate(examInput);
    setEditingExam(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#dashboard"
            onClick={(e) => e.preventDefault()}
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Syllab<span className="text-indigo-600 dark:text-indigo-400">YT</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <span className="text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              Subjects
            </span>
            <button
              type="button"
              onClick={onEditProfile}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Profile &amp; Syllabus
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onAddSubject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>
        </div>
      </header>

      <main id="dashboard" className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Welcome heading + quiet unboxed metadata */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {profile.displayName.split(' ')[0]}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span>{profile.branch}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.year}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.semester}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.languages.join(', ')}</span>
            </div>
          </div>

          <div className="flex md:hidden items-center gap-3">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              <User className="w-3.5 h-3.5" />
              Profile
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Top Summary Bar */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Overall Semester Progress */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Semester Progress
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {stats.overallPct}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                style={{ width: `${stats.overallPct}%` }}
              />
            </div>
          </div>

          {/* Total Videos Watched */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Videos Watched
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.totalWatched}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                {' '}/ {stats.totalVideos}
              </span>
            </div>
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.remaining} lectures remaining
            </div>
          </div>

          {/* Study Streak */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Study Streak
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {profile.studyStreak}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1.5">
                {profile.studyStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {profile.studyStreak > 0 ? 'Keep watching daily to extend it' : 'Complete a video to start your streak'}
            </div>
          </div>

          {/* Exam Countdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Exam Countdown
              </span>
              <button
                type="button"
                onClick={() => {
                  setExamInput(profile.examDate || '');
                  setEditingExam((v) => !v);
                }}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                {editingExam ? 'Cancel' : profile.examDate ? 'Edit date' : 'Set date'}
              </button>
            </div>

            {editingExam ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="date"
                  value={examInput}
                  onChange={(e) => setExamInput(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleSaveExam}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            ) : stats.daysLeft !== null ? (
              <>
                <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {stats.daysLeft > 0 ? `${stats.daysLeft}d left` : stats.daysLeft === 0 ? 'Today' : 'Passed'}
                </div>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {stats.remaining === 0
                    ? 'All lectures completed'
                    : stats.videosPerDay !== null
                    ? `Target pace: ${stats.videosPerDay} ${stats.videosPerDay === 1 ? 'video' : 'videos'}/day`
                    : 'Set upcoming exam date'}
                </div>
              </>
            ) : (
              <>
                <div className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  No date set
                </div>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Add your exam date for daily pacing
                </div>
              </>
            )}
          </div>
        </section>

        {/* Subject Grid */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Your Subjects
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Select any subject to open the video workspace
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                />
              ))}
            </div>
          ) : subjects.length === 0 ? (
            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center bg-white dark:bg-slate-900/50">
              <BookOpen className="w-8 h-8 text-indigo-500 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                No subjects added yet
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
                Add your first subject to pair it with a YouTube playlist, or import your entire semester syllabus at once from Profile &amp; Syllabus.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onAddSubject}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add First Subject
                </button>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Import Syllabus
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subjects.map((subject) => {
                const total = Math.max(0, subject.totalVideos);
                const done = Math.min(total, subject.watchedVideoIds.length);
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const confirming = confirmDeleteId === subject.id;

                return (
                  <article
                    key={subject.id}
                    className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden hover:border-indigo-400/80 dark:hover:border-indigo-600/80 transition-colors"
                  >
                    {/* Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onOpenSubject(subject)}
                      className="relative aspect-video w-full overflow-hidden bg-slate-900 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                    >
                      <img
                        src={subject.thumbnailUrl || getSubjectFallbackThumb(subject.name)}
                        alt={`${subject.name} playlist thumbnail`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = getSubjectFallbackThumb(subject.name);
                        }}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-xs text-slate-100">
                        <span className="truncate font-medium">{subject.channelTitle}</span>
                        <span className="shrink-0 font-mono tabular-nums">{subject.language}</span>
                      </div>
                    </button>

                    {/* Body */}
                    <div className="p-5 flex-1 flex flex-col">
                      <button
                        type="button"
                        onClick={() => onOpenSubject(subject)}
                        className="text-left focus-visible:outline-none"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {subject.code ? `${subject.code} · ` : ''}
                          {subject.units.length} {subject.units.length === 1 ? 'unit' : 'units'}
                        </div>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {subject.name}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
                          {subject.playlistTitle}
                        </p>
                      </button>

                      {/* Progress */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                            {done} / {total} videos completed
                          </span>
                          <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Card footer actions */}
                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        {confirming ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                              Remove subject?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteSubject(subject);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-700"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenSubject(subject)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap"
                            >
                              Open Workspace
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onChangePlaylist(subject)}
                                title="Change YouTube playlist"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Change Playlist
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(subject.id)}
                                aria-label={`Remove ${subject.name}`}
                                title={`Remove ${subject.name}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
