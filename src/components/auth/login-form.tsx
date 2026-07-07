'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { resolveLoginIdentifier } from '@/lib/username-auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/hooks/use-language';

export function LoginForm() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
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
        <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.emailOrUsername')}</label>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('auth.password')}</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? t('auth.loggingIn') : t('auth.login')}
      </button>
      <p className="text-center text-body-md text-text-muted">
        {t('auth.noAccount')}{' '}
        <a href="/signup" className="text-primary font-label-md text-label-md hover:underline">{t('auth.signUpLink')}</a>
      </p>
    </form>
  );
}
