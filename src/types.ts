export interface SyllabusUnit {
  unitNumber: number;
  title: string;
  topics: string[];
}

export interface ParsedSubject {
  name: string;
  code: string;
  units: SyllabusUnit[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  branch: string;
  year: '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
  semester: 'Sem 1' | 'Sem 2';
  languages: string[];
  examDate: string;
  studyStreak: number;
  lastStudyDate: string;
  onboardingComplete: boolean;
}

export interface PlaylistSummary {
  playlistId: string;
  title: string;
  channelTitle: string;
  language: string;
  thumbnailUrl: string;
  videoCount: number;
  source: 'youtube' | 'curated';
}

export interface PlaylistVideo {
  id: string;
  videoId: string;
  title: string;
  duration: string;
  position: number;
  unitHint?: string;
}

export interface SubjectDoc {
  id: string;
  ownerId: string;
  name: string;
  code: string;
  language: string;
  playlistId: string;
  playlistTitle: string;
  channelTitle: string;
  thumbnailUrl: string;
  playlistSource: 'youtube' | 'curated';
  totalVideos: number;
  completedCount: number;
  units: SyllabusUnit[];
  watchedVideoIds: string[];
  lastVideoId: string;
}

export interface StudySummary {
  title: string;
  keyPoints: string[];
  formulasOrConcepts: string[];
  examTips: string[];
  quickRevision: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const BRANCH_OPTIONS = [
  'CSE',
  'IT',
  'AI & ML',
  'Data Science',
  'Cyber Security',
  'IoT',
  'Custom',
] as const;

export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year'] as const;
export const SEMESTER_OPTIONS = ['Sem 1', 'Sem 2'] as const;
export const LANGUAGE_OPTIONS = [
  'English',
  'Telugu',
  'Hindi',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Bengali',
  'Marathi',
] as const;

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'item';
}

export function getEmbedUrl(videoId: string, playlistId: string): string {
  // Curated fallback videos encode `pl:<playlistId>:<1-based index>` so YouTube plays real lectures
  if (videoId.startsWith('pl:')) {
    const parts = videoId.split(':');
    const plId = parts[1] || playlistId;
    const index = Number(parts[2] || 1);
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(plId)}&index=${Math.max(1, index)}&rel=0&modestbranding=1`;
  }
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?list=${encodeURIComponent(playlistId)}&rel=0&modestbranding=1`;
}

export function getSubjectFallbackThumb(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('dbms') || lower.includes('database') || lower.includes('sql')) {
    return '/src/assets/images/thumb_dbms_1797731644430.jpg';
  }
  if (lower.includes('operating') || /\bos\b/.test(lower) || lower.includes('system programming')) {
    return '/src/assets/images/thumb_os_1797731642955.jpg';
  }
  if (lower.includes('network') || lower.includes('cyber') || lower.includes('security') || lower.includes('iot') || lower.includes('cloud')) {
    return '/src/assets/images/thumb_cn_1797731644549.jpg';
  }
  if (lower.includes('data structure') || lower.includes('algorithm') || lower.includes('dsa') || lower.includes('daa')) {
    return '/src/assets/images/thumb_dsa_1797731644742.jpg';
  }
  return '/src/assets/images/thumb_ai_ml_1797731643196.jpg';
}

export function formatTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
