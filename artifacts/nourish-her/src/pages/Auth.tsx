import { type FormEvent, useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import { BotanicalSprig, ErrorBanner, Logo, SageButton } from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

export default function Auth() {
  const [, navigate] = useLocation();
  const { user, login, register } = useAuth();
  const { t, language } = useI18n();

  const [mode, setMode] = useState<AuthMode>(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    if (m === 'signup' || m === 'forgot' || m === 'reset') return m;
    return 'signin';
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [devResetToken, setDevResetToken] = useState('');

  useEffect(() => {
    if (user && mode !== 'reset' && mode !== 'forgot') {
      navigate('/dashboard');
    }
  }, [user, mode, navigate]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setSuccessMsg('');
    setDevResetToken('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        await login(email.trim(), password);
        navigate('/dashboard');
      } else if (mode === 'signup') {
        await register({
          email: email.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          language,
        });
        navigate('/onboarding');
      } else if (mode === 'forgot') {
        const res = await apiFetch<{
          success: boolean;
          message: string;
          devResetToken?: string;
        }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        });
        setSuccessMsg(res.message);
        if (res.devResetToken) {
          setDevResetToken(res.devResetToken);
          setResetToken(res.devResetToken);
        }
      } else if (mode === 'reset') {
        const res = await apiFetch<{ success: boolean; message: string }>(
          '/api/auth/reset-password',
          {
            method: 'POST',
            body: JSON.stringify({ token: resetToken.trim(), password }),
          },
        );
        setSuccessMsg(res.message);
        setPassword('');
        setMode('signin');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sage-grain flex min-h-[100dvh] bg-[#FAF8F1] text-[#35483B]">
      {/* Left Botanical Panel */}
      <div className="relative hidden w-[43%] flex-col justify-between overflow-hidden bg-[#35483B] p-10 text-[#FAF8F1] lg:flex">
        <BotanicalSprig className="pointer-events-none absolute -bottom-8 -right-8 h-80 w-60 text-[#A7B3A0]/20" />
        <Logo dark to="/" />
        <div className="relative z-10 max-w-md pb-12">
          <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[#A7B3A0]">
            {t('app.tagline')}
          </p>
          <h1 className="font-display text-5xl leading-[1.06] tracking-[-0.035em]">
            A trusted, private place to listen in.
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-7 text-[#C8D3C4]">
            Your cycles, sleep, nutrition, movement, and reminders — stored securely and linked solely to your account.
          </p>
          <div className="mt-10 flex gap-2">
            <span className="h-1.5 w-12 rounded-full bg-[#A7B3A0]" />
            <span className="h-1.5 w-5 rounded-full bg-[#5B7060]" />
            <span className="h-1.5 w-5 rounded-full bg-[#5B7060]" />
          </div>
        </div>
        <p className="relative z-10 text-xs text-[#9EB09B]">Nourish Her · Sage Serenity</p>
      </div>

      {/* Form Panel */}
      <div className="flex flex-1 flex-col px-5 py-6 md:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo to="/" />
          </div>
          <Link href="/" className="text-sm font-semibold text-[#5E6E61] hover:text-[#35483B]">
            {t('auth.backHome')}
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#667867]">
            {mode === 'signin'
              ? t('auth.welcomeBack')
              : mode === 'signup'
                ? t('auth.startSpace')
                : mode === 'forgot'
                  ? t('auth.forgotTitle')
                  : t('auth.resetTitle')}
          </p>
          <h2 className="font-display text-4xl tracking-[-0.03em] text-[#35483B]">
            {mode === 'signin'
              ? t('auth.signInHeading')
              : mode === 'signup'
                ? t('auth.signUpHeading')
                : mode === 'forgot'
                  ? t('auth.forgotTitle')
                  : t('auth.resetTitle')}
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-[#5E6E61]">
            {mode === 'signin'
              ? t('auth.signInSub')
              : mode === 'signup'
                ? t('auth.signUpSub')
                : mode === 'forgot'
                  ? t('auth.forgotSub')
                  : t('auth.resetSub')}
          </p>

          {(mode === 'signin' || mode === 'signup') && (
            <div className="mt-7 flex rounded-xl bg-[#E8EBDD] p-1">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold ${
                  mode === 'signin'
                    ? 'bg-[#FFFFFF] text-[#35483B] shadow-sm'
                    : 'text-[#5E6E61]'
                }`}
              >
                {t('common.signIn')}
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold ${
                  mode === 'signup'
                    ? 'bg-[#FFFFFF] text-[#35483B] shadow-sm'
                    : 'text-[#5E6E61]'
                }`}
              >
                {t('common.createAccount')}
              </button>
            </div>
          )}

          <div className="mt-5 space-y-3" aria-live="polite">
            <ErrorBanner message={error} />
            {successMsg && (
              <div className="rounded-xl border border-[#C6D2BF] bg-[#E8EBDD] px-4 py-3 text-sm text-[#35483B]">
                <div className="flex items-start gap-2">
                  <Check size={17} className="mt-0.5 shrink-0" />
                  <div>
                    <p>{successMsg}</p>
                    {devResetToken && (
                      <div className="mt-2">
                        <p className="text-xs text-[#5E6E61]">
                          Local dev reset token (since no SMTP email server is configured):
                        </p>
                        <code className="mt-1 block break-all rounded-lg bg-[#FAF8F1] px-2.5 py-1.5 text-xs">
                          {devResetToken}
                        </code>
                        <button
                          type="button"
                          onClick={() => setMode('reset')}
                          className="mt-2 text-xs font-bold underline"
                        >
                          Continue to set new password →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-firstName" className="mb-1.5 block text-sm font-semibold">
                    {t('auth.firstName')}
                  </label>
                  <input
                    id="auth-firstName"
                    name="firstName"
                    required
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="sage-input"
                  />
                </div>
                <div>
                  <label htmlFor="auth-lastName" className="mb-1.5 block text-sm font-semibold">
                    {t('auth.lastName')} <span className="font-normal text-[#667867]">({t('common.optional')})</span>
                  </label>
                  <input
                    id="auth-lastName"
                    name="lastName"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="sage-input"
                  />
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold">
                  {t('auth.email')}
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="sage-input"
                />
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <label htmlFor="auth-token" className="mb-1.5 block text-sm font-semibold">
                  {t('auth.resetToken')}
                </label>
                <input
                  id="auth-token"
                  name="token"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="sage-input"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="auth-password" className="text-sm font-semibold">
                    {mode === 'reset' ? t('auth.newPassword') : t('auth.password')}
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-[#5E6E61] hover:text-[#35483B] hover:underline"
                    >
                      {t('auth.forgotLink')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'signin' ? 1 : 8}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signin' ? '••••••••' : 'At least 8 characters'}
                    className="sage-input pr-12"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#5E6E61] hover:bg-[#E8EBDD]"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}

            <SageButton type="submit" disabled={busy} className="mt-2 min-h-[48px] w-full">
              {busy
                ? t('common.loading')
                : mode === 'signin'
                  ? t('auth.signInBtn')
                  : mode === 'signup'
                    ? t('auth.signUpBtn')
                    : mode === 'forgot'
                      ? t('auth.sendResetBtn')
                      : t('auth.updatePasswordBtn')}
              <ArrowRight size={15} />
            </SageButton>

            {(mode === 'forgot' || mode === 'reset') && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-sm font-semibold text-[#5E6E61] hover:text-[#35483B] hover:underline"
                >
                  {t('auth.backToSignIn')}
                </button>
              </div>
            )}

            <p className="pt-3 text-center text-xs leading-5 text-[#667867]">
              {t('common.educationalNote')}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
