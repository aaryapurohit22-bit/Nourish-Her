import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Check, CheckCheck, Clock, Edit3, Plus, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EmptyState,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatusPill,
} from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { isPushSupported, subscribeToWebPush, unsubscribeFromWebPush } from '@/lib/push';
import type { AppNotification, Reminder, ReminderCategory } from '@/lib/types';

const CATEGORIES: ReminderCategory[] = [
  'period',
  'cycle',
  'symptoms',
  'hydration',
  'nutrition',
  'hygiene',
  'self_care',
];

export default function Reminders() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('hydration');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [frequency, setFrequency] = useState<Reminder['frequency']>('daily');
  const [saving, setSaving] = useState(false);
  const [pushStatus, setPushStatus] = useState('');
  const [error, setError] = useState('');
  const [permission, setPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  const loadData = useCallback(async () => {
    try {
      const [rRes, nRes] = await Promise.all([
        apiFetch<{ success: boolean; reminders: Reminder[] }>('/api/reminders'),
        apiFetch<{ success: boolean; notifications: AppNotification[] }>('/api/notifications'),
      ]);
      setReminders(rRes.reminders);
      setNotifications(nRes.notifications);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        category,
        scheduledDate: scheduledDate || null,
        scheduledTime,
        frequency,
        timezone: user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        enabled: true,
      };
      if (editingId) {
        await apiFetch(`/api/reminders/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/reminders', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEditingId(null);
      setTitle('');
      setMessage('');
      setScheduledDate('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (r: Reminder) => {
    await apiFetch(`/api/reminders/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: !r.enabled }),
    });
    await loadData();
  };

  const snooze = async (id: string) => {
    await apiFetch(`/api/reminders/${id}/snooze`, {
      method: 'POST',
      body: JSON.stringify({ minutes: 30 }),
    });
    await loadData();
  };

  const deleteReminder = async (id: string) => {
    await apiFetch(`/api/reminders/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const startEdit = (r: Reminder) => {
    setEditingId(r.id);
    setTitle(r.title);
    setMessage(r.message);
    setCategory(r.category);
    setScheduledDate(r.scheduledDate || '');
    setScheduledTime(r.scheduledTime);
    setFrequency(r.frequency);
  };

  const enablePush = async () => {
    setPushStatus('');
    try {
      const result = await subscribeToWebPush();
      setPushStatus(result.message);
      if (typeof Notification !== 'undefined') setPermission(Notification.permission);
    } catch (err) {
      setPushStatus(err instanceof Error ? err.message : t('common.error'));
    }
  };

  const disablePush = async () => {
    await unsubscribeFromWebPush();
    setPushStatus('Browser push notifications disabled.');
  };

  const sendTest = async () => {
    await apiFetch('/api/reminders/test-notification', { method: 'POST' });
    await loadData();
  };

  const markRead = async (id: string, isRead: boolean) => {
    await apiFetch(`/api/notifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    });
    await loadData();
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    await loadData();
  };

  const deleteNotification = async (id: string) => {
    await apiFetch(`/api/notifications/${id}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('rem.eyebrow')}
        title={t('rem.title')}
        description={t('rem.desc')}
      />

      <ErrorBanner message={error} />

      {/* Push Controls */}
      <section className="sage-card-soft flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#35483B] text-[#FAF8F1]">
            <BellRing size={19} />
          </span>
          <div>
            <h3 className="font-display text-xl text-[#35483B]">{t('rem.pushTitle')}</h3>
            <p className="mt-1 text-xs text-[#5E6E61]">
              Permission: <strong>{permission}</strong> · Timezone:{' '}
              <strong>{user?.timezone || 'UTC'}</strong>
            </p>
            {pushStatus && <p className="mt-1 text-xs font-semibold text-[#35483B]">{pushStatus}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isPushSupported() && (
            <>
              <SageButton onClick={() => void enablePush()}>
                <Bell size={15} /> {t('rem.enablePush')}
              </SageButton>
              <SageButton variant="outline" onClick={() => void disablePush()}>
                <BellOff size={15} /> {t('rem.disablePush')}
              </SageButton>
            </>
          )}
          <SageButton variant="beige" onClick={() => void sendTest()}>
            {t('rem.sendTest')}
          </SageButton>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Form */}
        <form onSubmit={handleSave} className="sage-card p-6 md:p-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-2xl text-[#35483B]">
              {editingId ? t('rem.edit') : t('rem.create')}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                  setMessage('');
                }}
                className="text-xs font-semibold text-[#5E6E61] underline"
              >
                {t('common.cancel')}
              </button>
            )}
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="rem-title" className="mb-1 block text-xs font-semibold">{t('rem.titleLabel')}</label>
              <input id="rem-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Drink a glass of water" className="sage-input" />
            </div>
            <div>
              <label htmlFor="rem-msg" className="mb-1 block text-xs font-semibold">{t('rem.messageLabel')}</label>
              <input id="rem-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Short gentle message" className="sage-input" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rem-cat" className="mb-1 block text-xs font-semibold">{t('rem.category')}</label>
                <select id="rem-cat" value={category} onChange={(e) => setCategory(e.target.value as ReminderCategory)} className="sage-input">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{t(`rem.cat.${c}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rem-freq" className="mb-1 block text-xs font-semibold">{t('rem.frequency')}</label>
                <select id="rem-freq" value={frequency} onChange={(e) => setFrequency(e.target.value as Reminder['frequency'])} className="sage-input">
                  <option value="once">{t('rem.freq.once')}</option>
                  <option value="daily">{t('rem.freq.daily')}</option>
                  <option value="weekly">{t('rem.freq.weekly')}</option>
                  <option value="monthly">{t('rem.freq.monthly')}</option>
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rem-time" className="mb-1 block text-xs font-semibold">{t('rem.time')}</label>
                <input id="rem-time" type="time" required value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="sage-input" />
              </div>
              <div>
                <label htmlFor="rem-date" className="mb-1 block text-xs font-semibold">{t('rem.dateOptional')}</label>
                <input id="rem-date" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="sage-input" />
              </div>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <SageButton type="submit" disabled={saving}>
              <Plus size={15} /> {saving ? t('common.saving') : t('common.save')}
            </SageButton>
          </div>
        </form>

        {/* Active Reminders List */}
        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">Your reminders</h3>
          {reminders.length === 0 ? (
            <EmptyState icon={Bell} title={t('common.noEntries')} />
          ) : (
            <div className="space-y-3">
              {reminders.map((r) => (
                <article key={r.id} className="rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#35483B]">{r.title}</p>
                        <StatusPill tone={r.enabled ? 'sage' : 'soft'}>
                          {r.enabled ? t('rem.enabled') : t('rem.disabled')}
                        </StatusPill>
                        <StatusPill tone="beige">{t(`rem.cat.${r.category}`)}</StatusPill>
                      </div>
                      <p className="mt-1 text-xs text-[#5E6E61]">
                        {r.scheduledTime} · {t(`rem.freq.${r.frequency}`)}{' '}
                        {r.scheduledDate ? `· ${r.scheduledDate}` : ''}
                      </p>
                      {r.message && <p className="mt-1 text-xs text-[#667867]">{r.message}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleEnabled(r)}
                      className="rounded-lg border border-[#CFD6C7] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold hover:border-[#35483B]"
                    >
                      {r.enabled ? t('rem.disabled') : t('rem.enabled')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void snooze(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#CFD6C7] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold"
                    >
                      <Clock size={12} /> {t('rem.snooze')}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#CFD6C7] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold"
                    >
                      <Edit3 size={12} /> {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteReminder(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DFB9B3] bg-[#FBF1EF] px-2.5 py-1 text-xs font-semibold text-[#823b31]"
                    >
                      <Trash2 size={12} /> {t('common.delete')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Persistent Notification History */}
      <section className="sage-card p-6 md:p-7">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="font-display text-2xl text-[#35483B]">{t('rem.history')}</h3>
          {notifications.some((n) => !n.isRead) && (
            <SageButton variant="quiet" onClick={() => void markAllRead()}>
              <CheckCheck size={15} /> {t('rem.markAllRead')}
            </SageButton>
          )}
        </div>
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title={t('rem.noNotifications')} />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  n.isRead
                    ? 'border-[#E3E7DC] bg-[#FFFFFF]'
                    : 'border-[#A7B3A0] bg-[#E8EBDD]/60'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#35483B]">{n.title}</p>
                    {!n.isRead && <StatusPill tone="forest">Unread</StatusPill>}
                  </div>
                  {n.message && <p className="mt-1 text-xs text-[#5E6E61]">{n.message}</p>}
                  <p className="mt-1 text-[11px] text-[#849284]">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void markRead(n.id, !n.isRead)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CFD6C7] bg-[#FAF8F1] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Check size={12} /> {n.isRead ? t('rem.markUnread') : t('rem.markRead')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteNotification(n.id)}
                    className="rounded-lg p-1.5 text-[#823b31] hover:bg-[#FBF1EF]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
