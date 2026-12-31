import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Edit3, Moon, Plus, Star, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  EmptyState,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatCard,
  StatusPill,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import { formatMinutes, type SleepLog, todayIso } from '@/lib/types';

export default function Sleep() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<SleepLog[]>([]);
  const [summary, setSummary] = useState<{
    totalEntries: number;
    avgDurationMinutes: number | null;
    avgQuality: number | null;
  }>({ totalEntries: 0, avgDurationMinutes: null, avgQuality: null });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [logDate, setLogDate] = useState(todayIso());
  const [sleepTime, setSleepTime] = useState('22:30');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [quality, setQuality] = useState(4);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<{
        success: boolean;
        entries: SleepLog[];
        summary: {
          totalEntries: number;
          avgDurationMinutes: number | null;
          avgQuality: number | null;
        };
      }>('/api/sleep');
      setEntries(res.entries);
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        logDate,
        sleepTime,
        wakeTime,
        quality,
        notes: notes.trim(),
      };
      if (editingId) {
        await apiFetch(`/api/sleep/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/sleep', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEditingId(null);
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (entry: SleepLog) => {
    setEditingId(entry.id);
    setLogDate(entry.logDate);
    setSleepTime(entry.sleepTime);
    setWakeTime(entry.wakeTime);
    setQuality(entry.quality);
    setNotes(entry.notes);
  };

  const deleteEntry = async (id: string) => {
    if (!window.confirm(t('common.deleteConfirm'))) return;
    await apiFetch(`/api/sleep/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const chartData = [...entries]
    .sort((a, b) => a.logDate.localeCompare(b.logDate))
    .slice(-14)
    .map((e) => ({
      date: e.logDate.slice(5),
      hours: Number((e.durationMinutes / 60).toFixed(1)),
      quality: e.quality,
    }));

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('sleep.eyebrow')}
        title={t('sleep.title')}
        description={t('sleep.desc')}
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('sleep.avgDuration')} value={formatMinutes(summary.avgDurationMinutes)} detail="From your saved nights" tone="forest" icon={Moon} />
        <StatCard label={t('sleep.avgQuality')} value={summary.avgQuality ? `${summary.avgQuality} / 5` : '—'} detail="Self-reported comfort" tone="soft" icon={Star} />
        <StatCard label={t('sleep.totalLogs')} value={String(summary.totalEntries)} detail="Saved permanently" tone="beige" icon={Moon} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={handleSave} className="sage-card p-6 md:p-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-2xl text-[#35483B]">
              {editingId ? t('common.edit') : t('sleep.logEntry')}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setNotes('');
                }}
                className="text-xs font-semibold text-[#5E6E61] underline"
              >
                {t('common.cancel')}
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sl-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
              <input id="sl-date" type="date" required value={logDate} onChange={(e) => setLogDate(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="sl-bed" className="mb-1 block text-xs font-semibold">{t('sleep.bedtime')}</label>
              <input id="sl-bed" type="time" required value={sleepTime} onChange={(e) => setSleepTime(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="sl-wake" className="mb-1 block text-xs font-semibold">{t('sleep.waketime')}</label>
              <input id="sl-wake" type="time" required value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="sage-input" />
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold">{t('sleep.quality')} ({quality}/5)</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={quality === q}
                  onClick={() => setQuality(q)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-bold ${
                    quality === q
                      ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                      : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#5E6E61]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('common.notes')}
            className="sage-input mt-4"
          />

          <div className="mt-4 flex justify-end">
            <SageButton type="submit" disabled={saving}>
              <Plus size={15} /> {saving ? t('common.saving') : t('common.save')}
            </SageButton>
          </div>
        </form>

        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('sleep.trend')}</h3>
          {chartData.length === 0 ? (
            <EmptyState icon={Moon} title={t('common.noEntries')} />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EBDD" />
                  <XAxis dataKey="date" tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <YAxis domain={[0, 12]} tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#FAF8F1',
                      border: '1px solid #CFD6C7',
                      borderRadius: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    stroke="#35483B"
                    strokeWidth={2}
                    fill="#A7B3A0"
                    fillOpacity={0.35}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* History */}
      <section className="sage-card p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('sleep.history')}</h3>
        {entries.length === 0 ? (
          <EmptyState icon={Moon} title={t('common.noEntries')} />
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => (
              <article key={entry.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#35483B]">{entry.logDate}</p>
                    <StatusPill tone="soft">{formatMinutes(entry.durationMinutes)}</StatusPill>
                    <StatusPill tone="beige">{entry.sleepTime} → {entry.wakeTime}</StatusPill>
                    <StatusPill tone="sage">Quality {entry.quality}/5</StatusPill>
                  </div>
                  {entry.notes && <p className="mt-1 text-xs text-[#5E6E61]">{entry.notes}</p>}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => startEdit(entry)} className="inline-flex items-center gap-1 rounded-lg border border-[#D9DFD1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold">
                    <Edit3 size={13} /> {t('common.edit')}
                  </button>
                  <button type="button" onClick={() => void deleteEntry(entry.id)} className="inline-flex items-center gap-1 rounded-lg border border-[#DFB9B3] bg-[#FBF1EF] px-3 py-1.5 text-xs font-semibold text-[#823b31]">
                    <Trash2 size={13} /> {t('common.delete')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="sage-card-soft p-6">
        <h3 className="font-display text-2xl text-[#35483B]">{t('sleep.guidance')}</h3>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-[#5E6E61]">
          <li>• Aim for a steady sleep and wake schedule most days of the week.</li>
          <li>• Dim screens and bright lights 30–60 minutes before bed to support natural wind-down.</li>
          <li>• Keep the bedroom cool, quiet, and comfortable; limit caffeine late in the afternoon.</li>
        </ul>
      </section>

      <EducationalNotice />
    </div>
  );
}
