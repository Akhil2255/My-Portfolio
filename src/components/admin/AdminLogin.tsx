import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { supabaseConfigError, supabaseEnvStatus } from '../../lib/supabase';

interface AdminLoginProps {
  onBackToPortfolio: () => void;
}

export default function AdminLogin({ onBackToPortfolio }: AdminLoginProps) {
  const { supabaseConfigured, signInWithEmail, requestPasswordReset } = usePortfolio();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Please enter your admin email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);

    if (!email.trim()) {
      setError('Please enter your admin email address.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setResetSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send password reset email.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode: 'login' | 'forgot') => {
    setMode(nextMode);
    setError(null);
    setResetSent(false);
  };

  return (
    <div className="min-h-screen bg-[#080808] bg-security-grid px-6 py-12 text-[#F5F5F5]">
      <div className="mx-auto flex max-w-md flex-col justify-center">
        <button
          type="button"
          onClick={onBackToPortfolio}
          className="mb-8 inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#999999] transition-colors hover:text-[#F5F5F5]"
        >
          <ArrowLeft className="h-4 w-4 text-[#D7192D]" />
          <span>Back to Portfolio</span>
        </button>

        <div className="border border-[#292929] bg-[#0C0C0C] p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#292929] pb-5">
            <div className="flex h-10 w-10 items-center justify-center border border-[#D7192D]/40 bg-[#D7192D]/10 text-[#D7192D]">
              {mode === 'forgot' ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <Lock className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                {mode === 'forgot' ? 'Password Recovery' : 'Private Console'}
              </p>
              <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                {mode === 'forgot' ? 'Reset Admin Password' : 'Admin Authentication'}
              </h1>
            </div>
          </div>

          {!supabaseConfigured ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3 border border-[#D7192D]/60 bg-[#D7192D]/10 p-4 text-xs leading-relaxed text-[#F5F5F5]">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    {supabaseConfigError
                      ? 'Supabase Configuration Needs Attention'
                      : 'Connect Supabase to Enable Admin Login'}
                  </p>
                  <p className="mt-1.5 text-[#999999]">
                    {supabaseConfigError ||
                      'Real authentication requires your Supabase project URL and public anon key in environment variables (Vercel Settings or .env.local):'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border border-[#292929] bg-[#080808] p-4 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F5F5F5]">VITE_SUPABASE_URL</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] ${
                      supabaseEnvStatus.urlValid ? 'text-emerald-400' : 'text-[#D7192D]'
                    }`}
                  >
                    {supabaseEnvStatus.urlValid ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Valid</span>
                      </>
                    ) : (
                      <span>{supabaseEnvStatus.urlPresent ? 'Invalid URL' : 'Missing'}</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F5F5F5]">VITE_SUPABASE_ANON_KEY</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] ${
                      supabaseEnvStatus.anonKeyValid ? 'text-emerald-400' : 'text-[#D7192D]'
                    }`}
                  >
                    {supabaseEnvStatus.anonKeyValid ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Set</span>
                      </>
                    ) : (
                      <span>Missing</span>
                    )}
                  </span>
                </div>
              </div>

              <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-[#999999]">
                <li>
                  Run <code className="text-[#F5F5F5]">supabase/schema.sql</code> in your Supabase SQL Editor.
                </li>
                <li>
                  In Supabase &rarr; Authentication &rarr; Users, create a user with your admin email (<span className="text-[#F5F5F5]">Auto Confirm User</span> checked).
                </li>
                <li>
                  Add <code className="text-[#F5F5F5]">VITE_SUPABASE_URL</code> (e.g. <code className="text-[#F5F5F5]">https://xyz.supabase.co</code>) and <code className="text-[#F5F5F5]">VITE_SUPABASE_ANON_KEY</code> to <code className="text-[#F5F5F5]">.env.local</code> or Vercel Environment Variables, then redeploy/restart.
                </li>
              </ol>
            </div>
          ) : mode === 'forgot' ? (
            <form onSubmit={handleResetRequest} className="mt-6 space-y-5" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-[#D7192D] bg-[#D7192D]/10 p-3 text-xs text-[#F5F5F5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                  <span>{error}</span>
                </div>
              )}

              {resetSent && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 border border-[#292929] bg-[#080808] p-3.5 text-xs leading-relaxed text-[#F5F5F5]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                  <span>
                    Password reset email sent to{' '}
                    <strong className="text-[#F5F5F5]">{email.trim()}</strong>. Check your inbox and open the link to set a new password.
                  </span>
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#999999]">
                Enter your authorized admin email address and we&apos;ll send a Supabase recovery link to set a new password.
              </p>

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#999999]"
                >
                  Admin Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder-[#999999]/50 transition-colors focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Mail className="h-4 w-4" />
                <span>{submitting ? 'Sending Reset Email...' : 'Send Reset Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-center text-xs font-semibold uppercase tracking-[0.16em] text-[#999999] transition-colors hover:text-[#F5F5F5]"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-5" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-[#D7192D] bg-[#D7192D]/10 p-3 text-xs text-[#F5F5F5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#999999]"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder-[#999999]/50 transition-colors focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#999999]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D7192D] transition-colors hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder-[#999999]/50 transition-colors focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{submitting ? 'Authenticating...' : 'Sign In to Dashboard'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
