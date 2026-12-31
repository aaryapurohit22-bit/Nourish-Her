import { type FormEvent, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Check, Globe, Lock, LogOut, User as UserIcon } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import { ErrorBanner, SageButton, SectionTitle } from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { LANGUAGE_LABELS, useI18n } from '@/lib/i18n';
import type { CyclePhaseKey, Language, MenopauseStatus, PcosStatus } from '@/lib/types';

export default function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const [, navigate] = useLocation();
  const { t } = useI18n();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [age, setAge] = useState(user?.age?.toString() || '');
  const [bmi, setBmi] = useState(user?.bmi?.toString() || '');
  const [cyclePhase, setCyclePhase] = useState<CyclePhaseKey | ''>(user?.cyclePhase || '');
  const [menopauseStatus, setMenopauseStatus] = useState<MenopauseStatus>(user?.menopauseStatus || '');
  const [pcosStatus, setPcosStatus] = useState<PcosStatus>(user?.pcosStatus || '');
  const [language, setLanguage] = useState<Language>(user?.language || 'en');
  const [timezone, setTimezone] = useState(user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [pushEnabled, setPushEnabled] = useState(user?.pushEnabled ?? true);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSaved, setPwSaved] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setAge(user.age?.toString() || '');
    setBmi(user.bmi?.toString() || '');
    setCyclePhase(user.cyclePhase);
    setMenopauseStatus(user.menopauseStatus);
    setPcosStatus(user.pcosStatus);
    setLanguage(user.language);
    setTimezone(user.timezone || 'UTC');
    setPushEnabled(user.pushEnabled);
  }, [user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSaved(false);
    setProfileError('');
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        age: age ? Number(age) : null,
        bmi: bmi ? Number(bmi) : null,
        cyclePhase,
        menopauseStatus,
        pcosStatus,
        language,
        timezone: timezone.trim() || 'UTC',
        pushEnabled,
      });
      setProfileSaved(true);
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    setPwSaved('');
    setPwError('');
    try {
      const res = await apiFetch<{ success: boolean; message: string }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      );
      setPwSaved(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setPwSaving(false);
    }
  };

  const commonTimezones = [
    'UTC',
    'Asia/Kolkata',
    'Asia/Dubai',
    'Europe/London',
    'Europe/Paris',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Australia/Sydney',
  ];

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('set.eyebrow')}
        title={t('set.title')}
        description={t('set.desc')}
        action={
          <SageButton
            variant="outline"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <LogOut size={16} /> {t('common.logout')}
          </SageButton>
        }
      />

      <form onSubmit={handleSaveProfile} className="sage-card p-6 md:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E8EBDD] text-[#35483B]">
            <UserIcon size={18} />
          </span>
          <div>
            <h3 className="font-display text-2xl text-[#35483B]">{t('set.profile')}</h3>
            <p className="text-xs text-[#5E6E61]">{user?.email}</p>
          </div>
        </div>

        <ErrorBanner message={profileError} />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="set-first" className="mb-1.5 block text-sm font-semibold">{t('auth.firstName')}</label>
            <input id="set-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="sage-input" />
          </div>
          <div>
            <label htmlFor="set-last" className="mb-1.5 block text-sm font-semibold">{t('auth.lastName')}</label>
            <input id="set-last" value={lastName} onChange={(e) => setLastName(e.target.value)} className="sage-input" />
          </div>
          <div>
            <label htmlFor="set-age" className="mb-1.5 block text-sm font-semibold">{t('nutr.age')}</label>
            <input id="set-age" type="number" min={10} max={120} value={age} onChange={(e) => setAge(e.target.value)} className="sage-input" />
          </div>
          <div>
            <label htmlFor="set-bmi" className="mb-1.5 block text-sm font-semibold">{t('nutr.bmi')}</label>
            <input id="set-bmi" type="number" min={10} max={80} step="0.1" value={bmi} onChange={(e) => setBmi(e.target.value)} className="sage-input" />
          </div>
          <div>
            <label htmlFor="set-phase" className="mb-1.5 block text-sm font-semibold">{t('cycle.phases')}</label>
            <select id="set-phase" value={cyclePhase} onChange={(e) => setCyclePhase(e.target.value as CyclePhaseKey | '')} className="sage-input">
              <option value="">{t('common.notSet')}</option>
              <option value="menstrual">{t('cycle.menstrual')}</option>
              <option value="follicular">{t('cycle.follicular')}</option>
              <option value="ovulation">{t('cycle.ovulation')}</option>
              <option value="luteal">{t('cycle.luteal')}</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-meno" className="mb-1.5 block text-sm font-semibold">{t('nav.menopause')}</label>
            <select id="set-meno" value={menopauseStatus} onChange={(e) => setMenopauseStatus(e.target.value as MenopauseStatus)} className="sage-input">
              <option value="">{t('common.notSet')}</option>
              <option value="none">Not menopausal</option>
              <option value="perimenopause">Perimenopause</option>
              <option value="menopause">Menopause</option>
              <option value="postmenopause">Postmenopause</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-pcos" className="mb-1.5 block text-sm font-semibold">{t('nav.pcos')}</label>
            <select id="set-pcos" value={pcosStatus} onChange={(e) => setPcosStatus(e.target.value as PcosStatus)} className="sage-input">
              <option value="">{t('common.notSet')}</option>
              <option value="yes">Relevant to me</option>
              <option value="no">Not relevant</option>
              <option value="unsure">Not sure</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-lang" className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
              <Globe size={14} /> {t('common.language')}
            </label>
            <select id="set-lang" value={language} onChange={(e) => setLanguage(e.target.value as Language)} className="sage-input">
              {LANGUAGE_LABELS.map((l) => (
                <option key={l.code} value={l.code}>{l.native} ({l.label})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="set-tz" className="mb-1.5 block text-sm font-semibold">{t('set.timezone')}</label>
            <select id="set-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="sage-input">
              {!commonTimezones.includes(timezone) && <option value={timezone}>{timezone}</option>}
              {commonTimezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>

        <label className="mt-5 flex items-center gap-3 text-sm font-medium text-[#35483B]">
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(e) => setPushEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#35483B]"
          />
          {t('rem.pushTitle')}
        </label>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E7DC] pt-5">
          <div aria-live="polite">
            {profileSaved && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#35483B]">
                <Check size={16} /> {t('common.saved')}
              </span>
            )}
          </div>
          <SageButton type="submit" disabled={profileSaving}>
            {profileSaving ? t('common.saving') : t('set.saveProfile')}
          </SageButton>
        </div>
      </form>

      <form onSubmit={handleChangePassword} className="sage-card p-6 md:p-8">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F1EBE1] text-[#35483B]">
            <Lock size={18} />
          </span>
          <h3 className="font-display text-2xl text-[#35483B]">{t('set.security')}</h3>
        </div>
        <ErrorBanner message={pwError} />
        {pwSaved && (
          <p className="mb-4 rounded-xl bg-[#E8EBDD] px-4 py-2.5 text-sm font-medium text-[#35483B]">
            {pwSaved}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pw-current" className="mb-1.5 block text-sm font-semibold">
              {t('set.currentPassword')}
            </label>
            <input
              id="pw-current"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="sage-input"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="mb-1.5 block text-sm font-semibold">
              {t('auth.newPassword')}
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="sage-input"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <SageButton type="submit" disabled={pwSaving}>
            {pwSaving ? t('common.saving') : t('set.updatePassword')}
          </SageButton>
        </div>
      </form>
    </div>
  );
}
