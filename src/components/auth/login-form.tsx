'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { resolveLoginIdentifier } from '@/lib/username-auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

export function LoginForm() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  // Navigate only once useAuth's context has actually caught up with the new session
  // (its onAuthStateChanged handler + forced token refresh are async and can take a
  // couple hundred ms) — pushing to /dashboard immediately after signIn resolves races
  // ProtectedRoute, which reads the still-stale (pre-login) `user`/`loading` state and
  // bounces straight back to /login before the context updates.
  useEffect(() => {
    if (submitted && user) {
      router.push('/dashboard');
    }
  }, [submitted, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, resolveLoginIdentifier(identifier), password);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.loginFailed'));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      <div>
        <label
          htmlFor="identifier"
          className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1.5"
        >
          {t('auth.emailOrUsername')}
        </label>
        <div className="relative rounded-xl">
          <span className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 leading-none text-text-muted text-[20px]">
            person
          </span>
          <input
            id="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            placeholder={t('auth.identifierPlaceholder')}
            className="block w-full rounded-xl border border-border-subtle bg-surface-card py-3 pl-11 pr-4 text-on-surface placeholder:text-text-muted shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-sm sm:text-base transition-all duration-150"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1.5"
        >
          {t('auth.password')}
        </label>
        <div className="relative rounded-xl">
          <span className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 leading-none text-text-muted text-[20px]">
            lock
          </span>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••••••"
            className="block w-full rounded-xl border border-border-subtle bg-surface-card py-3 pl-11 pr-11 text-on-surface placeholder:text-text-muted shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-sm sm:text-base transition-all duration-150"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            title={t('auth.togglePassword')}
            aria-label={t('auth.togglePassword')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-on-surface transition-colors focus:outline-none"
          >
            <span className="material-symbols-outlined leading-none text-[20px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm pt-1">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary/30"
          />
          <span className="text-on-surface-variant font-medium">{t('auth.rememberMe')}</span>
        </label>
      </div>

      {error && <p className="text-error text-label-sm">{error}</p>}

      <div className="pt-2">
        <button
          type="submit"
          disabled={loading}
          className="tap-target w-full group flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container hover:opacity-95 py-3.5 px-5 text-on-primary font-label-md text-label-md shadow-lg shadow-primary/25 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:transform-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <span>{loading ? t('auth.loggingIn') : t('auth.login')}</span>
          {!loading && (
            <span className="material-symbols-outlined text-[20px] transition-transform duration-200 group-hover:translate-x-1">
              arrow_forward
            </span>
          )}
        </button>
      </div>
    </form>
  );
}
