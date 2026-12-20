import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AuthView, VerifyEmailView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingView } from './components/OnboardingView';
import { PlaylistModal } from './components/PlaylistModal';
import { WorkspaceView } from './components/WorkspaceView';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  createOrUpdateUserProfile,
  createSubject,
  deleteSubject,
  fetchSubjects,
  fetchUserProfile,
  recordStudyActivity,
  swapSubjectPlaylist,
  updateExamDate,
  updateSubjectProgress,
} from './lib/firestoreService';
import type {
  ParsedSubject,
  PlaylistSummary,
  SubjectDoc,
  UserProfile,
} from './types';

function SyllabYTApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [subjects, setSubjects] = useState<SubjectDoc[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [modalState, setModalState] = useState<
    | null
    | { mode: 'add' }
    | { mode: 'swap'; subject: SubjectDoc }
  >(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setSubjects([]);
        setActiveSubjectId(null);
        setEditingProfile(false);
        return;
      }

      if (!nextUser.emailVerified) {
        setProfile(null);
        setSubjects([]);
        return;
      }

      setLoadingData(true);
      try {
        const [prof, subs] = await Promise.all([
          fetchUserProfile(nextUser.uid),
          fetchSubjects(nextUser.uid),
        ]);
        setProfile(prof);
        setSubjects(subs);
      } catch (err) {
        console.error('Failed to load user workspace:', err);
      } finally {
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('syllabyt-theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    const verified = Boolean(refreshed?.emailVerified);
    setEmailVerified(verified);
    if (refreshed && verified) {
      setLoadingData(true);
      try {
        const [prof, subs] = await Promise.all([
          fetchUserProfile(refreshed.uid),
          fetchSubjects(refreshed.uid),
        ]);
        setProfile(prof);
        setSubjects(subs);
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleOnboardingComplete = async (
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
  ) => {
    if (!user) return;
    const isExisting = Boolean(profile);
    await createOrUpdateUserProfile(
      user.uid,
      {
        ...profileData,
        email: user.email || '',
        photoURL: user.photoURL || undefined,
        onboardingComplete: true,
      },
      isExisting
    );

    const created: SubjectDoc[] = [];
    for (const item of subjectsToCreate) {
      const doc = await createSubject(user.uid, {
        name: item.subject.name,
        code: item.subject.code || '',
        language: profileData.languages[0] || item.playlist.language || 'English',
        units: item.subject.units || [],
        playlist: item.playlist,
      });
      created.push(doc);
    }

    const updatedProfile: UserProfile = {
      uid: user.uid,
      displayName: profileData.displayName,
      email: user.email || '',
      photoURL: user.photoURL || undefined,
      branch: profileData.branch,
      year: profileData.year,
      semester: profileData.semester,
      languages: profileData.languages,
      examDate: profileData.examDate,
      studyStreak: profile?.studyStreak ?? 0,
      lastStudyDate: profile?.lastStudyDate ?? '',
      onboardingComplete: true,
    };

    setProfile(updatedProfile);
    if (created.length > 0) {
      setSubjects((prev) => [...prev, ...created]);
    }
    setEditingProfile(false);
  };

  const handleUpdateExamDate = async (date: string) => {
    if (!user || !profile) return;
    await updateExamDate(user.uid, date);
    setProfile({ ...profile, examDate: date });
  };

  const handleToggleWatched = async (
    subject: SubjectDoc,
    videoId: string,
    totalVideos: number,
    lastVideoId: string
  ) => {
    if (!user || !profile) return;
    const exists = subject.watchedVideoIds.includes(videoId);
    const nextIds = exists
      ? subject.watchedVideoIds.filter((id) => id !== videoId)
      : [...subject.watchedVideoIds, videoId];
    const safeTotal = Math.max(nextIds.length, totalVideos);

    // Optimistic update for responsive playback controls
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subject.id
          ? {
              ...s,
              watchedVideoIds: nextIds,
              completedCount: nextIds.length,
              totalVideos: safeTotal,
              lastVideoId,
            }
          : s
      )
    );

    await updateSubjectProgress(user.uid, subject.id, nextIds, safeTotal, lastVideoId);

    if (!exists) {
      const streak = await recordStudyActivity(profile);
      setProfile((prev) => (prev ? { ...prev, ...streak } : prev));
    }
  };

  const handleModalSelect = async (
    subjectName: string,
    subjectCode: string,
    playlist: PlaylistSummary
  ) => {
    if (!user) return;
    if (modalState?.mode === 'swap') {
      const target = modalState.subject;
      await swapSubjectPlaylist(user.uid, target.id, playlist);
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === target.id
            ? {
                ...s,
                playlistId: playlist.playlistId,
                playlistTitle: playlist.title,
                channelTitle: playlist.channelTitle,
                thumbnailUrl: playlist.thumbnailUrl,
                playlistSource: playlist.source,
                language: playlist.language,
                totalVideos: playlist.videoCount,
                completedCount: 0,
                watchedVideoIds: [],
                lastVideoId: '',
              }
            : s
        )
      );
    } else {
      const created = await createSubject(user.uid, {
        name: subjectName,
        code: subjectCode,
        language: playlist.language,
        units: [],
        playlist,
      });
      setSubjects((prev) => [...prev, created]);
    }
  };

  const handleDeleteSubject = async (subject: SubjectDoc) => {
    if (!user) return;
    await deleteSubject(user.uid, subject.id);
    setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
    if (activeSubjectId === subject.id) {
      setActiveSubjectId(null);
    }
  };

  if (!authReady || (emailVerified && loadingData && !profile)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2.5 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
        Loading SyllabYT…
      </div>
    );
  }

  if (!user) {
    return <AuthView theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (!emailVerified) {
    return (
      <VerifyEmailView
        email={user.email || ''}
        onRefresh={handleRefreshVerification}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!profile || !profile.onboardingComplete || editingProfile) {
    return (
      <OnboardingView
        initialProfile={profile}
        userDisplayName={user.displayName || ''}
        userEmail={user.email || ''}
        isEditingProfile={editingProfile}
        onCancel={editingProfile ? () => setEditingProfile(false) : undefined}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  const activeSubject = activeSubjectId
    ? subjects.find((s) => s.id === activeSubjectId) || null
    : null;

  return (
    <>
      {activeSubject ? (
        <WorkspaceView
          uid={user.uid}
          subject={activeSubject}
          theme={theme}
          onToggleTheme={toggleTheme}
          onBack={() => setActiveSubjectId(null)}
          onChangePlaylist={(sub) => setModalState({ mode: 'swap', subject: sub })}
          onToggleWatched={handleToggleWatched}
        />
      ) : (
        <DashboardView
          profile={profile}
          subjects={subjects}
          loading={loadingData}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSubject={(sub) => setActiveSubjectId(sub.id)}
          onAddSubject={() => setModalState({ mode: 'add' })}
          onChangePlaylist={(sub) => setModalState({ mode: 'swap', subject: sub })}
          onDeleteSubject={handleDeleteSubject}
          onUpdateExamDate={handleUpdateExamDate}
          onEditProfile={() => setEditingProfile(true)}
          onSignOut={handleSignOut}
        />
      )}

      {modalState && (
        <PlaylistModal
          mode={modalState.mode}
          initialSubjectName={modalState.mode === 'swap' ? modalState.subject.name : ''}
          initialLanguage={
            modalState.mode === 'swap'
              ? modalState.subject.language
              : profile.languages[0] || 'English'
          }
          onClose={() => setModalState(null)}
          onSelect={handleModalSelect}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SyllabYTApp />
    </ErrorBoundary>
  );
}
