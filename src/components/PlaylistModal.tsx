import { type FormEvent, useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { searchPlaylistsApi } from '../lib/api';
import {
  LANGUAGE_OPTIONS,
  type PlaylistSummary,
  getSubjectFallbackThumb,
} from '../types';

interface PlaylistModalProps {
  mode: 'add' | 'swap';
  initialSubjectName?: string;
  initialLanguage?: string;
  onClose: () => void;
  onSelect: (subjectName: string, subjectCode: string, playlist: PlaylistSummary) => Promise<void>;
}

export function PlaylistModal({
  mode,
  initialSubjectName = '',
  initialLanguage = 'English',
  onClose,
  onSelect,
}: PlaylistModalProps) {
  const [subjectName, setSubjectName] = useState(initialSubjectName);
  const [subjectCode, setSubjectCode] = useState('');
  const [language, setLanguage] = useState(initialLanguage);
  const [results, setResults] = useState<PlaylistSummary[]>([]);
  const [source, setSource] = useState<'youtube' | 'curated'>('curated');
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const runSearch = async (queryText: string, lang: string) => {
    const clean = queryText.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await searchPlaylistsApi(clean, lang);
      setResults(data.playlists);
      setSource(data.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search playlists.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'swap' && initialSubjectName) {
      void runSearch(initialSubjectName, initialLanguage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(subjectName, language);
  };

  const handlePick = async (playlist: PlaylistSummary) => {
    const name = subjectName.trim() || initialSubjectName || playlist.title;
    setSubmittingId(playlist.playlistId);
    setError('');
    try {
      await onSelect(name, subjectCode.trim(), { ...playlist, language });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save playlist.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'add' ? 'Add Subject' : 'Change Playlist'}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {mode === 'add' ? 'Add a new subject' : `Change playlist for ${initialSubjectName}`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Search by subject and language to pick your preferred teacher.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearchSubmit} className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className={mode === 'add' ? 'sm:col-span-6' : 'sm:col-span-8'}>
              <label htmlFor="pl-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Subject or teacher query
              </label>
              <input
                id="pl-subject"
                type="text"
                required
                maxLength={100}
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. DBMS, Operating Systems, Abdul Bari"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {mode === 'add' && (
              <div className="sm:col-span-2">
                <label htmlFor="pl-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Code
                </label>
                <input
                  id="pl-code"
                  type="text"
                  maxLength={20}
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  placeholder="CS401"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className="sm:col-span-4">
              <label htmlFor="pl-lang" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Language
              </label>
              <select
                id="pl-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {source === 'youtube' ? 'Live YouTube Data API results' : 'Curated CSE playlist catalog'}
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search Playlists
            </button>
          </div>
        </form>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto syllabyt-scroll p-6 space-y-3">
          {error && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 animate-pulse"
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Enter a subject name above and click Search Playlists to browse matching courses.
            </div>
          ) : (
            results.map((pl) => (
              <div
                key={`${pl.playlistId}-${pl.title}`}
                className="flex flex-col sm:flex-row gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors bg-white dark:bg-slate-950/40"
              >
                <div className="w-full sm:w-40 aspect-video rounded-lg overflow-hidden bg-slate-900 shrink-0">
                  <img
                    src={pl.thumbnailUrl || getSubjectFallbackThumb(subjectName)}
                    alt={pl.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = getSubjectFallbackThumb(subjectName);
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {pl.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{pl.channelTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pl.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{pl.videoCount} videos</span>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={submittingId !== null}
                      onClick={() => handlePick(pl)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      {submittingId === pl.playlistId && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {mode === 'add' ? 'Add Subject' : 'Use Playlist'}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
