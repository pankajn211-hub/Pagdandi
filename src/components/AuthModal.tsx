import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { isValidEmail } from '@/src/lib/validation';
import type { AccountType } from '@/src/types/travel';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'signup';
  defaultRole?: AccountType;
  onClose: () => void;
}

export function AuthModal({ open, initialMode = 'login', defaultRole = 'traveller', onClose }: AuthModalProps) {
  const {
    firebaseUser,
    emailVerified,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    resetPassword,
    resendVerificationEmail,
    refreshAuthAndProfile,
    signOutUser,
  } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>(initialMode);
  const [accountType, setAccountType] = useState<AccountType>(defaultRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const formatFirebaseError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method). Please enable Email/Password there or sign in instantly with Google below.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please check your credentials or reset your password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please log in instead.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Google sign-in window was closed before completing authentication.';
    }
    return raw;
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle(accountType);
      showToast({ type: 'success', title: 'Signed in with Google', message: 'Welcome to Pagdandi.' });
      onClose();
    } catch (err) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await resetPassword(email);
        setInfoMsg('Password reset link sent. Please check your inbox.');
      } catch (err) {
        setErrorMsg(formatFirebaseError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUpWithEmail({
          email,
          password,
          fullName,
          accountType,
        });
        if (res.needsVerification) {
          setInfoMsg('Verification email sent! Please click the link in your inbox, then press "I have verified".');
        } else {
          showToast({ type: 'success', title: 'Account created', message: 'Welcome to Pagdandi.' });
          onClose();
        }
      } else {
        await signInWithEmail(email, password);
        showToast({ type: 'success', title: 'Welcome back', message: 'Signed in successfully.' });
        onClose();
      }
    } catch (err) {
      setErrorMsg(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const waitingForEmailVerification = Boolean(firebaseUser && !emailVerified);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 sm:p-8 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-lg p-2 text-[#4A5D52] hover:bg-[#F1F3EF] hover:text-[#132A1E]"
        >
          <X className="w-5 h-5" />
        </button>

        {waitingForEmailVerification ? (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#132A1E]">Verify your email address</h2>
            <p className="text-sm text-[#4A5D52] leading-relaxed">
              We sent a verification link to <strong className="text-[#132A1E]">{firebaseUser?.email}</strong>.
              Verifying your email keeps our community bookings and messages secure.
            </p>
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs text-[#B42318]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {infoMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] p-3 text-xs text-[#067647]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={async () => {
                  setSubmitting(true);
                  await refreshAuthAndProfile();
                  setSubmitting(false);
                  if (firebaseUser?.emailVerified) {
                    showToast({ type: 'success', title: 'Email verified', message: 'Your account is active.' });
                    onClose();
                  } else {
                    setErrorMsg('Your email is still unverified. Please click the link in your email first.');
                  }
                }}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#132A1E] disabled:opacity-60"
              >
                <RefreshCw className="w-4 h-4" />
                I have verified — Continue
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resendVerificationEmail();
                  setInfoMsg('Verification email resent.');
                }}
                className="rounded-lg border border-[#E2E6DE] px-4 py-2.5 text-sm font-medium text-[#132A1E] hover:bg-[#F1F3EF]"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                onClick={signOutUser}
                className="text-xs text-[#4A5D52] hover:text-[#132A1E] underline pt-1"
              >
                Sign out and use another account
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <p className="text-xs font-medium text-[#2D6A4F]">Pagdandi Community</p>
              <h2 className="font-display text-2xl font-semibold text-[#132A1E] mt-1">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'signup'
                  ? 'Join as a Traveller or Host'
                  : 'Reset your password'}
              </h2>
            </div>

            {mode !== 'reset' && (
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F3EF] p-1 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'login' ? 'bg-white text-[#132A1E] shadow-xs' : 'text-[#4A5D52] hover:text-[#132A1E]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'signup' ? 'bg-white text-[#132A1E] shadow-xs' : 'text-[#4A5D52] hover:text-[#132A1E]'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            {mode === 'signup' && (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-[#132A1E] mb-2">Account type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType('traveller')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                      accountType === 'traveller'
                        ? 'border-[#1B4332] bg-[#F1F3EF] text-[#132A1E]'
                        : 'border-[#E2E6DE] bg-white text-[#4A5D52]'
                    }`}
                  >
                    <span className="block font-semibold">Traveller</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">Discover & book locals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('host')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                      accountType === 'host'
                        ? 'border-[#1B4332] bg-[#F1F3EF] text-[#132A1E]'
                        : 'border-[#E2E6DE] bg-white text-[#4A5D52]'
                    }`}
                  >
                    <span className="block font-semibold">Local Host</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">Share local experiences</span>
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs text-[#B42318]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {infoMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] p-3 text-xs text-[#067647]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#CBD2C4] bg-white px-4 py-2.5 text-sm font-medium text-[#132A1E] hover:bg-[#F9FAF8] transition-colors disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
                <div className="my-5 flex items-center gap-3 text-xs text-[#4A5D52]">
                  <span className="h-px flex-1 bg-[#E2E6DE]" />
                  <span>or with email</span>
                  <span className="h-px flex-1 bg-[#E2E6DE]" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-[#132A1E] mb-1">Full name</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#4A5D52] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Negi"
                      className="w-full rounded-lg border border-[#E2E6DE] bg-white pl-9 pr-3 py-2.5 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#132A1E] mb-1">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#4A5D52] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    maxLength={180}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[#E2E6DE] bg-white pl-9 pr-3 py-2.5 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <label className="block text-xs font-medium text-[#132A1E] mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#4A5D52] absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-lg border border-[#E2E6DE] bg-white pl-9 pr-3 py-2.5 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#132A1E] transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Log In'
                  : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs text-[#4A5D52]">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="hover:text-[#132A1E] underline"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="hover:text-[#132A1E] underline"
                >
                  Back to log in
                </button>
              )}
              <span className="text-[11px] text-[#4A5D52]">Secured by Firebase Auth</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
