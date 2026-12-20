import type {
  ParsedSubject,
  PlaylistSummary,
  PlaylistVideo,
  QuizQuestion,
  StudySummary,
} from '../types';

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function parseSyllabusApi(payload: {
  text?: string;
  fileBase64?: string;
  fileMimeType?: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';
  branch?: string;
  year?: string;
  semester?: string;
}): Promise<ParsedSubject[]> {
  const res = await fetch('/api/syllabus/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonOrThrow<{ subjects: ParsedSubject[] }>(res);
  return data.subjects || [];
}

export async function searchPlaylistsApi(
  subject: string,
  language?: string
): Promise<{ source: 'youtube' | 'curated'; playlists: PlaylistSummary[] }> {
  const params = new URLSearchParams({ subject });
  if (language) params.set('language', language);
  const res = await fetch(`/api/youtube/search?${params.toString()}`);
  return readJsonOrThrow<{ source: 'youtube' | 'curated'; playlists: PlaylistSummary[] }>(res);
}

export async function fetchPlaylistVideosApi(
  playlistId: string,
  subjectHint?: string
): Promise<{
  playlistId: string;
  source: 'youtube' | 'curated';
  videos: PlaylistVideo[];
}> {
  const params = subjectHint ? `?subject=${encodeURIComponent(subjectHint)}` : '';
  const res = await fetch(`/api/youtube/playlist/${encodeURIComponent(playlistId)}${params}`);
  return readJsonOrThrow<{
    playlistId: string;
    source: 'youtube' | 'curated';
    videos: PlaylistVideo[];
  }>(res);
}

export async function summarizeTopicApi(payload: {
  subjectName: string;
  unitTitle?: string;
  videoTitle: string;
  topics?: string[];
  language?: string;
}): Promise<StudySummary> {
  const res = await fetch('/api/ai/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonOrThrow<{ summary: StudySummary }>(res);
  return data.summary;
}

export async function generateQuizApi(payload: {
  subjectName: string;
  unitTitle?: string;
  videoTitle?: string;
  topics?: string[];
}): Promise<QuizQuestion[]> {
  const res = await fetch('/api/ai/quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJsonOrThrow<{ questions: QuizQuestion[] }>(res);
  return data.questions || [];
}
