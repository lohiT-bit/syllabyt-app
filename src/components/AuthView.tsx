import { type FormEvent, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ThemeToggle } from './ThemeToggle';

const HERO_IMAGE = '/src/assets/images/hero_syllabyt_workspace_1797731645372.jpg';

interface AuthViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please double-check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Google Sign-In or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in right now.';
  }
}

export function AuthView({ theme, onToggleTheme }: AuthViewProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        await sendEmailVerification(cred.user).catch(() => undefined);
        setInfo('Account created. Please check your inbox to verify your email.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Clean 3-zone top bar */}
      <header className="w-full max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          Syllab<span className="text-indigo-600 dark:text-indigo-400">YT</span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <a href="#workflow" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Workflow
          </a>
          <a href="#branches" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Branches
          </a>
          <a href="#study-tools" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Study Tools
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main split-screen hero & auth */}
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Editorial Left Showcase */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl overflow-hidden relative border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[420px]">
          <img
            src={HERO_IMAGE}
            alt="Minimalist computer science student desk with laptop and open notebook"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/60 to-slate-950/35" />

          <div className="relative z-10 p-8 sm:p-10 lg:p-12 flex flex-col justify-between h-full">
            <div className="text-xs font-medium tracking-wide text-indigo-200/90">
              Built for B.Tech CSE, IT, AI &amp; ML, Data Science, Cyber Security &amp; IoT
            </div>

            <div className="max-w-xl mt-16">
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Turn your college syllabus into a trackable YouTube learning hub.
              </h1>
              <p className="mt-5 text-base text-slate-200 leading-relaxed max-w-lg">
                Upload a semester syllabus PDF or paste the text. SyllabYT organizes every subject, matches playlists in your preferred language, tracks watched lectures, saves notes per video, and builds exam revision quizzes.
              </p>

              <div
                id="workflow"
                className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-200"
              >
                <div>
                  <div className="font-display font-semibold text-white">01. Parse Syllabus</div>
                  <div className="text-xs text-slate-300 mt-1">PDF, photo, or text into unit-wise subjects</div>
                </div>
                <div>
                  <div className="font-display font-semibold text-white">02. Match Playlists</div>
                  <div className="text-xs text-slate-300 mt-1">English, Telugu, Hindi, Tamil, Kannada &amp; more</div>
                </div>
                <div>
                  <div className="font-display font-semibold text-white">03. Track &amp; Revise</div>
                  <div className="text-xs text-slate-300 mt-1">Progress pace, notes, summaries &amp; MCQ quizzes</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 sm:p-10">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {mode === 'signin' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              {mode === 'signin'
                ? 'Sign in to pick up your semester progress and notes.'
                : 'Start tracking your B.Tech subjects in under two minutes.'}
            </p>

            {/* Segmented Mode Toggle */}
            <div className="mt-6 grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="mt-6 w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-xs text-slate-500 dark:text-slate-400">or with email</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
                  {error}
                </p>
              )}

              {info && (
                <p className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                {busy
                  ? 'Please wait…'
                  : mode === 'signin'
                  ? 'Sign In to SyllabYT'
                  : 'Create Account'}
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Compact capability strip */}
      <section
        id="branches"
        className="w-full max-w-7xl mx-auto px-6 py-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8"
      >
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Aligned to B.Tech Computing Branches
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
            CSE · Information Technology · AI &amp; ML · Data Science · Cyber Security · Internet of Things · Custom curriculums
          </p>
        </div>
        <div id="study-tools">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Designed for Exam Preparation
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
            Daily pace exam countdown · Per-video auto-saved notes · Crisp topic summaries · 5-question MCQ practice quizzes
          </p>
        </div>
      </section>
    </div>
  );
}

interface VerifyEmailViewProps {
  email: string;
  onRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function VerifyEmailView({ email, onRefresh, onSignOut }: VerifyEmailViewProps) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const handleResend = async () => {
    if (!auth.currentUser) return;
    setBusy(true);
    setStatus('');
    try {
      await sendEmailVerification(auth.currentUser);
      setStatus('Verification link sent. Check your inbox and spam folder.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setBusy(true);
    setStatus('');
    try {
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
        <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5">
          <Mail className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Verify your email
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
          We sent a verification link to <span className="font-medium text-slate-900 dark:text-slate-200">{email}</span>. Click the link inside to unlock your personal SyllabYT workspace.
        </p>

        {status && (
          <p className="mt-4 text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900/70 rounded-lg px-3.5 py-2.5">
            {status}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleCheck}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            I have verified my email
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleResend}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            <RefreshCw className="w-4 h-4" />
            Resend verification link
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            Sign out and use a different account
          </button>
        </div>
      </div>
    </div>
  );
}
