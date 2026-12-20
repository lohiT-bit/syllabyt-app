import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  type PlaylistSummary,
  type StudySummary,
  type SubjectDoc,
  type SyllabusUnit,
  type UserProfile,
  formatTodayIso,
  sanitizeDocId,
} from '../types';
import { OperationType, db, handleFirestoreError } from './firebase';

function clampString(val: string | undefined, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function sanitizeUnits(units: SyllabusUnit[]): SyllabusUnit[] {
  return units.slice(0, 12).map((u, idx) => ({
    unitNumber: Number.isInteger(u.unitNumber) ? u.unitNumber : idx + 1,
    title: clampString(u.title || `Unit ${idx + 1}`, 120),
    topics: (Array.isArray(u.topics) ? u.topics : [])
      .map((t) => clampString(t, 120))
      .filter(Boolean)
      .slice(0, 10),
  }));
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: data.uid,
      displayName: data.displayName || 'Student',
      email: data.email || '',
      photoURL: data.photoURL || undefined,
      branch: data.branch || 'CSE',
      year: data.year || '2nd Year',
      semester: data.semester || 'Sem 1',
      languages: Array.isArray(data.languages) && data.languages.length > 0 ? data.languages : ['English'],
      examDate: data.examDate || '',
      studyStreak: typeof data.studyStreak === 'number' ? data.studyStreak : 0,
      lastStudyDate: data.lastStudyDate || '',
      onboardingComplete: Boolean(data.onboardingComplete),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  uid: string,
  payload: {
    displayName: string;
    email: string;
    photoURL?: string;
    branch: string;
    year: '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
    semester: 'Sem 1' | 'Sem 2';
    languages: string[];
    examDate: string;
    onboardingComplete: boolean;
  },
  isExisting: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const cleanLanguages = (payload.languages.length > 0 ? payload.languages : ['English'])
    .map((l) => clampString(l, 40))
    .filter(Boolean)
    .slice(0, 6);

  const common: Record<string, unknown> = {
    displayName: clampString(payload.displayName || 'Student', 100),
    branch: clampString(payload.branch || 'CSE', 60),
    year: payload.year,
    semester: payload.semester,
    languages: cleanLanguages,
    examDate: clampString(payload.examDate, 20),
    onboardingComplete: payload.onboardingComplete,
    updatedAt: serverTimestamp(),
  };

  if (payload.photoURL) {
    common.photoURL = clampString(payload.photoURL, 500);
  }

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid), common);
    } else {
      await setDoc(doc(db, 'users', uid), {
        ...common,
        uid,
        email: clampString(payload.email, 160),
        studyStreak: 0,
        lastStudyDate: '',
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateExamDate(uid: string, examDate: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      examDate: clampString(examDate, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordStudyActivity(profile: UserProfile): Promise<{ studyStreak: number; lastStudyDate: string }> {
  const today = formatTodayIso();
  if (profile.lastStudyDate === today) {
    return { studyStreak: profile.studyStreak, lastStudyDate: today };
  }

  let nextStreak = 1;
  if (profile.lastStudyDate) {
    const prev = new Date(`${profile.lastStudyDate}T00:00:00`);
    const now = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((now.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak = Math.min(3650, profile.studyStreak + 1);
    } else if (diffDays === 0) {
      nextStreak = Math.max(1, profile.studyStreak);
    }
  }

  const path = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      studyStreak: nextStreak,
      lastStudyDate: today,
      updatedAt: serverTimestamp(),
    });
    return { studyStreak: nextStreak, lastStudyDate: today };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchSubjects(uid: string): Promise<SubjectDoc[]> {
  const path = `users/${uid}/subjects`;
  try {
    const q = query(
      collection(db, 'users', uid, 'subjects'),
      where('ownerId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        name: data.name || 'Untitled Subject',
        code: data.code || '',
        language: data.language || 'English',
        playlistId: data.playlistId || '',
        playlistTitle: data.playlistTitle || '',
        channelTitle: data.channelTitle || '',
        thumbnailUrl: data.thumbnailUrl || '',
        playlistSource: data.playlistSource === 'youtube' ? 'youtube' : 'curated',
        totalVideos: typeof data.totalVideos === 'number' ? data.totalVideos : 0,
        completedCount: typeof data.completedCount === 'number' ? data.completedCount : 0,
        units: Array.isArray(data.units) ? data.units : [],
        watchedVideoIds: Array.isArray(data.watchedVideoIds) ? data.watchedVideoIds : [],
        lastVideoId: data.lastVideoId || '',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createSubject(
  uid: string,
  input: {
    id?: string;
    name: string;
    code: string;
    language: string;
    units: SyllabusUnit[];
    playlist: PlaylistSummary;
  }
): Promise<SubjectDoc> {
  const subjectId = sanitizeDocId(input.id || `${input.name}-${Date.now().toString(36)}`);
  const path = `users/${uid}/subjects/${subjectId}`;

  const docData = {
    ownerId: uid,
    name: clampString(input.name, 120),
    code: clampString(input.code, 30),
    language: clampString(input.language || input.playlist.language || 'English', 40),
    playlistId: clampString(input.playlist.playlistId, 120),
    playlistTitle: clampString(input.playlist.title, 200),
    channelTitle: clampString(input.playlist.channelTitle, 120),
    thumbnailUrl: clampString(input.playlist.thumbnailUrl, 500),
    playlistSource: input.playlist.source,
    totalVideos: Math.max(0, Math.min(500, Math.round(input.playlist.videoCount || 0))),
    completedCount: 0,
    units: sanitizeUnits(input.units),
    watchedVideoIds: [] as string[],
    lastVideoId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'subjects', subjectId), docData);
    return {
      id: subjectId,
      ownerId: uid,
      name: docData.name,
      code: docData.code,
      language: docData.language,
      playlistId: docData.playlistId,
      playlistTitle: docData.playlistTitle,
      channelTitle: docData.channelTitle,
      thumbnailUrl: docData.thumbnailUrl,
      playlistSource: docData.playlistSource,
      totalVideos: docData.totalVideos,
      completedCount: 0,
      units: docData.units,
      watchedVideoIds: [],
      lastVideoId: '',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSubjectProgress(
  uid: string,
  subjectId: string,
  watchedVideoIds: string[],
  totalVideos: number,
  lastVideoId: string
): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  const bounded = Array.from(new Set(watchedVideoIds)).slice(0, 300);
  const safeTotal = Math.max(bounded.length, Math.min(500, Math.round(totalVideos)));
  try {
    await updateDoc(doc(db, 'users', uid, 'subjects', subjectId), {
      watchedVideoIds: bounded,
      completedCount: bounded.length,
      totalVideos: safeTotal,
      lastVideoId: clampString(lastVideoId, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function swapSubjectPlaylist(
  uid: string,
  subjectId: string,
  playlist: PlaylistSummary
): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'subjects', subjectId), {
      playlistId: clampString(playlist.playlistId, 120),
      playlistTitle: clampString(playlist.title, 200),
      channelTitle: clampString(playlist.channelTitle, 120),
      thumbnailUrl: clampString(playlist.thumbnailUrl, 500),
      playlistSource: playlist.source,
      language: clampString(playlist.language || 'English', 40),
      totalVideos: Math.max(0, Math.min(500, Math.round(playlist.videoCount || 0))),
      completedCount: 0,
      watchedVideoIds: [],
      lastVideoId: '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(uid: string, subjectId: string): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'subjects', subjectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchVideoNote(
  uid: string,
  subjectId: string,
  rawVideoId: string
): Promise<{ content: string; exists: boolean }> {
  const videoId = sanitizeDocId(rawVideoId);
  const path = `users/${uid}/subjects/${subjectId}/notes/${videoId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'subjects', subjectId, 'notes', videoId));
    if (!snap.exists()) return { content: '', exists: false };
    return { content: String(snap.data().content || ''), exists: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveVideoNote(
  uid: string,
  subjectId: string,
  rawVideoId: string,
  videoTitle: string,
  content: string,
  exists: boolean
): Promise<void> {
  const videoId = sanitizeDocId(rawVideoId);
  const path = `users/${uid}/subjects/${subjectId}/notes/${videoId}`;
  try {
    const ref = doc(db, 'users', uid, 'subjects', subjectId, 'notes', videoId);
    if (exists) {
      await updateDoc(ref, {
        videoTitle: clampString(videoTitle, 220),
        content: content.slice(0, 15000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        subjectId,
        videoId,
        videoTitle: clampString(videoTitle, 220),
        content: content.slice(0, 15000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchVideoSummary(
  uid: string,
  subjectId: string,
  rawVideoId: string
): Promise<{ summary: StudySummary | null; exists: boolean }> {
  const videoId = sanitizeDocId(rawVideoId);
  const path = `users/${uid}/subjects/${subjectId}/summaries/${videoId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'subjects', subjectId, 'summaries', videoId));
    if (!snap.exists()) return { summary: null, exists: false };
    const d = snap.data();
    return {
      exists: true,
      summary: {
        title: String(d.title || ''),
        keyPoints: Array.isArray(d.keyPoints) ? d.keyPoints : [],
        formulasOrConcepts: Array.isArray(d.formulasOrConcepts) ? d.formulasOrConcepts : [],
        examTips: Array.isArray(d.examTips) ? d.examTips : [],
        quickRevision: String(d.quickRevision || ''),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveVideoSummary(
  uid: string,
  subjectId: string,
  rawVideoId: string,
  summary: StudySummary,
  exists: boolean
): Promise<void> {
  const videoId = sanitizeDocId(rawVideoId);
  const path = `users/${uid}/subjects/${subjectId}/summaries/${videoId}`;
  const cleanPayload = {
    title: clampString(summary.title || 'Topic Summary', 220),
    keyPoints: (summary.keyPoints || []).map((s) => clampString(s, 350)).slice(0, 15),
    formulasOrConcepts: (summary.formulasOrConcepts || []).map((s) => clampString(s, 350)).slice(0, 15),
    examTips: (summary.examTips || []).map((s) => clampString(s, 300)).slice(0, 10),
    quickRevision: clampString(summary.quickRevision || '', 2500),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'users', uid, 'subjects', subjectId, 'summaries', videoId);
    if (exists) {
      await updateDoc(ref, cleanPayload);
    } else {
      await setDoc(ref, {
        ...cleanPayload,
        ownerId: uid,
        subjectId,
        videoId,
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
