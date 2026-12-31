import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowRight, CalendarDays, Check, Target } from 'lucide-react';
import { ApiError } from '@workspace/api-client-react';
import { ErrorBanner, Logo, SageButton } from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function Onboarding() {
  const [, navigate] = useLocation();
  const { user, updateProfile } = useAuth();
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [goals, setGoals] = useState<string[]>(user?.onboardingGoals || []);
  const [regularity, setRegularity] = useState(user?.cycleRegularity || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const goalOptions = [
    'Understand my cycle',
    'Support my energy & sleep',
    'Manage PCOS / PCOD',
    'Prepare for menopause',
    'Build balanced nutrition habits',
    'Gentle fitness & wellness',
  ];

  const regularityOptions = [
    'My periods are regular',
    'My periods are changing or irregular',
    'I am not sure yet',
    'I do not currently have periods',
  ];

  const toggleGoal = (value: string) => {
    setGoals((curr) =>
      curr.includes(value) ? curr.filter((x) => x !== value) : [...curr, value],
    );
  };

  const finish = async () => {
    setSaving(true);
    setError('');
    try {
      await updateProfile({
        onboardingGoals: goals,
        cycleRegularity: regularity,
        onboardingCompleted: true,
        pcosOptIn: goals.includes('Manage PCOS / PCOD') ? true : user?.pcosOptIn,
        menopauseOptIn: goals.includes('Prepare for menopause') ? true : user?.menopauseOptIn,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sage-grain botanical-grid min-h-[100dvh] bg-[#FAF8F1] px-5 py-6 text-[#35483B] md:px-10">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo to="/dashboard" />
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="text-sm font-semibold text-[#5E6E61] hover:text-[#35483B]"
        >
          {t('onb.skip')}
        </button>
      </div>

      <div className="mx-auto grid max-w-5xl gap-10 py-12 md:grid-cols-[0.78fr_1.22fr] md:items-center md:py-20">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#667867]">
            {t('onb.eyebrow')}
          </p>
          <h1 className="mt-3 font-display text-4xl leading-[1.08] tracking-[-0.03em] md:text-5xl">
            {step === 1 ? t('onb.q1') : t('onb.q2')}
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#5E6E61]">{t('onb.sub')}</p>
          <div className="mt-8 flex items-center gap-2">
            <div className="h-1.5 w-16 rounded-full bg-[#35483B]" />
            <div
              className={`h-1.5 w-16 rounded-full ${
                step === 2 ? 'bg-[#35483B]' : 'bg-[#D5DCCB]'
              }`}
            />
            <span className="ml-2 text-xs font-semibold text-[#5E6E61]">0{step} / 02</span>
          </div>
        </div>

        <div className="sage-card p-6 md:p-8">
          <div className="mb-6 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#35483B]">
              {step === 1 ? 'Select any that fit you' : 'Choose the closest option'}
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E8EBDD] text-[#35483B]">
              {step === 1 ? <Target size={18} /> : <CalendarDays size={18} />}
            </span>
          </div>

          <ErrorBanner message={error} />

          <div className="mt-3 space-y-2.5">
            {step === 1
              ? goalOptions.map((option) => {
                  const selected = goals.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleGoal(option)}
                      className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                        selected
                          ? 'border-[#35483B] bg-[#E8EBDD] text-[#26352B]'
                          : 'border-[#DFE4D8] bg-[#FAF8F1] text-[#5E6E61] hover:border-[#A7B3A0]'
                      }`}
                    >
                      <span>{option}</span>
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full ${
                          selected
                            ? 'bg-[#35483B] text-[#FAF8F1]'
                            : 'border border-[#B7C0AF]'
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })
              : regularityOptions.map((option) => {
                  const selected = regularity === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRegularity(option)}
                      className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                        selected
                          ? 'border-[#35483B] bg-[#E8EBDD] text-[#26352B]'
                          : 'border-[#DFE4D8] bg-[#FAF8F1] text-[#5E6E61] hover:border-[#A7B3A0]'
                      }`}
                    >
                      <span>{option}</span>
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full ${
                          selected
                            ? 'bg-[#35483B] text-[#FAF8F1]'
                            : 'border border-[#B7C0AF]'
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })}
          </div>

          <div className="mt-7 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`text-sm font-semibold text-[#5E6E61] hover:text-[#35483B] ${
                step === 1 ? 'invisible' : ''
              }`}
            >
              {t('common.back')}
            </button>
            <SageButton
              disabled={saving}
              onClick={() => (step === 1 ? setStep(2) : void finish())}
            >
              {saving
                ? t('common.saving')
                : step === 1
                  ? t('common.continue')
                  : t('onb.finish')}
              <ArrowRight size={15} />
            </SageButton>
          </div>
        </div>
      </div>
    </div>
  );
}
