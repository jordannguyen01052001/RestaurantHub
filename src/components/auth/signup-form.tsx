'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { registerUser } from '@/lib/auth';
import { useAuth } from '@/lib/hooks/use-auth';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();
  const { user } = useAuth();

  // Same race fix as LoginForm: wait for useAuth's context to actually reflect the new
  // session before navigating, rather than pushing immediately after registerUser
  // resolves (which would race ProtectedRoute's stale-context check).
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
      await registerUser(email, password, displayName, restaurantName);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
      setLoading(false);
    }
  };

  const fields: Array<{ label: string; value: string; setter: (v: string) => void; type: string }> = [
    { label: 'Restaurant Name', value: restaurantName, setter: setRestaurantName, type: 'text' },
    { label: 'Your Name', value: displayName, setter: setDisplayName, type: 'text' },
    { label: 'Email', value: email, setter: setEmail, type: 'email' },
    { label: 'Password', value: password, setter: setPassword, type: 'password' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      {fields.map((f) => (
        <div key={f.label}>
          <label className="font-label-md text-label-md text-on-surface-variant">{f.label}</label>
          <input
            type={f.type}
            value={f.value}
            onChange={(e) => f.setter(e.target.value)}
            required
            minLength={f.type === 'password' ? 6 : undefined}
            className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
      ))}
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? 'Creating account...' : 'Sign Up'}
      </button>
      <p className="text-center text-body-md text-text-muted">
        Already have an account?{' '}
        <a href="/login" className="text-primary font-label-md text-label-md hover:underline">Log in</a>
      </p>
      <p className="text-center text-xs text-text-muted">
        Bằng việc đăng ký, bạn đồng ý với{' '}
        <a href="/terms" className="text-primary underline">Điều khoản dịch vụ</a>{' '}
        và{' '}
        <a href="/privacy" className="text-primary underline">Chính sách bảo mật</a>.
      </p>
    </form>
  );
}
