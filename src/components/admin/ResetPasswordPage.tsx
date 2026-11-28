import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

interface ResetPasswordPageProps {
  onCompleteToAdmin: () => void;
  onBackToPortfolio: () => void;
}

export default function ResetPasswordPage({
  onCompleteToAdmin,
  onBackToPortfolio,
}: ResetPasswordPageProps) {
  const {
    supabaseConfigured,
    session,
    authLoading,
    recoveryUrlError,
    updateUserPassword,
    clearPasswordRecovery,
  } = usePortfolio();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(recoveryUrlError);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (recoveryUrlError) {
      setError(recoveryUrlError);
    }
  }, [recoveryUrlError]);

  // Auto-redirect to /admin shortly after a successful password update
  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      clearPasswordRecovery();
      onCompleteToAdmin();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [success, clearPasswordRecovery, onCompleteToAdmin]);

  const handleGoToAdmin = () => {
    clearPasswordRecovery();
    onCompleteToAdmin();
  };

  const handleCancelToPortfolio = () => {
    clearPasswordRecovery();
    onBackToPortfolio();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updateUserPassword(newPassword);
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update password. Please request a fresh reset link.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] bg-security-grid px-6 py-12 text-[#F5F5F5]">
      <div className="mx-auto flex max-w-md flex-col justify-center">
        <button
          type="button"
          onClick={handleCancelToPortfolio}
          className="mb-8 inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#999999] transition-colors hover:text-[#F5F5F5]"
        >
          <ArrowLeft className="h-4 w-4 text-[#D7192D]" />
          <span>Back to Portfolio</span>
        </button>

        <div className="border border-[#292929] bg-[#0C0C0C] p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#292929] pb-5">
            <div className="flex h-10 w-10 items-center justify-center border border-[#D7192D]/40 bg-[#D7192D]/10 text-[#D7192D]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                Account Recovery
              </p>
              <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                Reset Password
              </h1>
            </div>
          </div>

          {success ? (
            <div className="mt-6 space-y-5">
              <div
                role="status"
                className="flex items-start gap-3 border border-[#292929] bg-[#080808] p-4 text-xs leading-relaxed text-[#F5F5F5]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    Password Updated Successfully
                  </p>
                  <p className="mt-1 text-[#999999]">
                    Redirecting you to <code className="text-[#F5F5F5]">/admin</code> to sign in with your new password...
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoToAdmin}
                className="flex w-full items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors hover:bg-transparent"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Go to Admin Login</span>
              </button>
            </div>
          ) : authLoading ? (
            <div className="mt-6 py-6 text-center font-mono text-xs uppercase tracking-[0.18em] text-[#999999]">
              Verifying recovery session...
            </div>
          ) : !supabaseConfigured ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 border border-[#D7192D] bg-[#D7192D]/10 p-3 text-xs text-[#F5F5F5]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                <span>
                  Supabase environment variables are not configured in this environment.
                </span>
              </div>
            </div>
          ) : !session ? (
            <div className="mt-6 space-y-5">
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-[#D7192D] bg-[#D7192D]/10 p-4 text-xs leading-relaxed text-[#F5F5F5]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="font-semibold uppercase tracking-wider">
                    Recovery Link Invalid or Expired
                  </p>
                  <p className="mt-1 text-[#999999]">
                    {error ||
                      'This password reset link is missing a valid recovery token or has already been used. Request a new password reset email from Admin Login.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoToAdmin}
                className="flex w-full items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors hover:bg-transparent"
              >
                <span>Back to Admin Login</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-[#D7192D] bg-[#D7192D]/10 p-3 text-xs text-[#F5F5F5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D7192D]" />
                  <span>{error}</span>
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#999999]">
                Enter a new password for{' '}
                <span className="font-medium text-[#F5F5F5]">
                  {session.user.email}
                </span>
                .
              </p>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#999999]"
                >
                  New Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full border border-[#292929] bg-[#080808] py-2.5 pl-3.5 pr-10 text-sm text-[#F5F5F5] placeholder-[#999999]/50 transition-colors focus:border-[#D7192D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999999] hover:text-[#F5F5F5]"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#999999]"
                >
                  Confirm Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full border border-[#292929] bg-[#080808] py-2.5 pl-3.5 pr-10 text-sm text-[#F5F5F5] placeholder-[#999999]/50 transition-colors focus:border-[#D7192D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999999] hover:text-[#F5F5F5]"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
