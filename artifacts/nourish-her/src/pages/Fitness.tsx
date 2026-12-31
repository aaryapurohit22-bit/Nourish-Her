import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Activity, Dumbbell, Leaf, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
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
import { type FitnessLog, todayIso } from '@/lib/types';

const MOVEMENT_IDEAS = [
  {
    title: '10-minute morning walk',
    type: 'walking' as const,
    duration: 10,
    intensity: 'gentle' as const,
    desc: 'Easy sunlight walk to gently wake up your body and mood.',
  },
  {
    title: 'Restorative yoga flow',
    type: 'yoga' as const,
    duration: 20,
    intensity: 'gentle' as const,
    desc: 'Slow breathing paired with hip and lower-back release poses.',
  },
  {
    title: 'Neck, shoulder & hip stretch',
    type: 'stretching' as const,
    duration: 12,
    intensity: 'gentle' as const,
    desc: 'Beginner-friendly mobility break for desk or low-energy days.',
  },
  {
    title: 'Beginner bodyweight strength',
    type: 'strength' as const,
    duration: 25,
    intensity: 'moderate' as const,
    desc: 'Squats, wall push-ups, glute bridges, and gentle core holds.',
  },
];

export default function Fitness() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<FitnessLog[]>([]);
  const [summary, setSummary] = useState({ totalMinutes: 0, totalSessions: 0 });
  const [logDate, setLogDate] = useState(todayIso());
  const [activityType, setActivityType] = useState<FitnessLog['activityType']>('walking');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [intensity, setIntensity] = useState<FitnessLog['intensity']>('gentle');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<{
        success: boolean;
        entries: FitnessLog[];
        summary: { totalMinutes: number; totalSessions: number };
      }>('/api/fitness');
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
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/fitness', {
        method: 'POST',
        body: JSON.stringify({
          logDate,
          activityType,
          title: title.trim(),
          durationMinutes: Number(durationMinutes),
          intensity,
          notes: notes.trim(),
        }),
      });
      setTitle('');
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const quickLog = async (idea: (typeof MOVEMENT_IDEAS)[number]) => {
    await apiFetch('/api/fitness', {
      method: 'POST',
      body: JSON.stringify({
        logDate: todayIso(),
        activityType: idea.type,
        title: idea.title,
        durationMinutes: idea.duration,
        intensity: idea.intensity,
        notes: idea.desc,
      }),
    });
    await loadData();
  };

  const deleteEntry = async (id: string) => {
    await apiFetch(`/api/fitness/${id}`, { method: 'DELETE' });
    await loadData();
  };

  // Aggregate last 14 logged dates for chart
  const byDate = new Map<string, number>();
  for (const e of entries) {
    byDate.set(e.logDate, (byDate.get(e.logDate) ?? 0) + e.durationMinutes);
  }
  const chartData = [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, minutes]) => ({ date: date.slice(5), minutes }));

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('fit.eyebrow')}
        title={t('fit.title')}
        description={t('fit.desc')}
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('fit.totalMinutes')} value={`${summary.totalMinutes} ${t('dash.minutes')}`} detail="All saved sessions" tone="forest" icon={Dumbbell} />
        <StatCard label={t('fit.totalSessions')} value={String(summary.totalSessions)} detail="Personal movement log" tone="soft" icon={Activity} />
        <StatCard label="Latest session" value={entries[0]?.logDate || t('common.notSet')} detail={entries[0]?.title || t('common.noEntries')} tone="beige" icon={Leaf} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={handleSave} className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('fit.logActivity')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fit-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
              <input id="fit-date" type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="fit-type" className="mb-1 block text-xs font-semibold">{t('fit.activityType')}</label>
              <select id="fit-type" value={activityType} onChange={(e) => setActivityType(e.target.value as FitnessLog['activityType'])} className="sage-input">
                <option value="walking">Walking</option>
                <option value="yoga">Yoga</option>
                <option value="stretching">Stretching</option>
                <option value="strength">Strength</option>
                <option value="cardio">Cardio</option>
                <option value="mobility">Mobility</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor="fit-title" className="mb-1 block text-xs font-semibold">{t('fit.titleLabel')}</label>
            <input id="fit-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Evening park walk" className="sage-input" />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fit-dur" className="mb-1 block text-xs font-semibold">{t('fit.duration')}</label>
              <input id="fit-dur" type="number" min={1} max={600} required value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="sage-input" />
            </div>
            <div>
              <label htmlFor="fit-int" className="mb-1 block text-xs font-semibold">{t('fit.intensity')}</label>
              <select id="fit-int" value={intensity} onChange={(e) => setIntensity(e.target.value as FitnessLog['intensity'])} className="sage-input">
                <option value="gentle">Gentle</option>
                <option value="moderate">Moderate</option>
                <option value="vigorous">Vigorous</option>
              </select>
            </div>
          </div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('common.notes')} className="sage-input mt-3" />
          <div className="mt-4 flex justify-end">
            <SageButton type="submit" disabled={saving}>
              <Plus size={15} /> {t('common.save')}
            </SageButton>
          </div>
        </form>

        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('fit.chart')}</h3>
          {chartData.length === 0 ? (
            <EmptyState icon={Dumbbell} title={t('common.noEntries')} />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EBDD" />
                  <XAxis dataKey="date" tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#FAF8F1',
                      border: '1px solid #CFD6C7',
                      borderRadius: 12,
                    }}
                  />
                  <Bar dataKey="minutes" fill="#35483B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Beginner Movement Ideas */}
      <section className="sage-card-soft p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('fit.ideas')}</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {MOVEMENT_IDEAS.map((idea) => (
            <div key={idea.title} className="flex items-start justify-between gap-3 rounded-2xl bg-[#FAF8F1] p-4">
              <div>
                <p className="text-sm font-semibold text-[#35483B]">{idea.title}</p>
                <p className="mt-1 text-xs leading-5 text-[#5E6E61]">{idea.desc}</p>
                <div className="mt-2 flex gap-1.5">
                  <StatusPill tone="beige">{idea.duration} min</StatusPill>
                  <StatusPill tone="sage">{idea.intensity}</StatusPill>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void quickLog(idea)}
                className="shrink-0 rounded-lg bg-[#E8EBDD] px-3 py-1.5 text-xs font-semibold text-[#35483B] hover:bg-[#35483B] hover:text-[#FAF8F1]"
              >
                + Log
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* History */}
      <section className="sage-card p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('fit.history')}</h3>
        {entries.length === 0 ? (
          <EmptyState icon={Activity} title={t('common.noEntries')} />
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => (
              <article key={entry.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#35483B]">{entry.title}</p>
                    <StatusPill tone="soft">{entry.durationMinutes} min</StatusPill>
                    <StatusPill tone="beige">{entry.activityType}</StatusPill>
                    <StatusPill tone="sage">{entry.intensity}</StatusPill>
                  </div>
                  <p className="mt-1 text-xs text-[#5E6E61]">{entry.logDate} {entry.notes ? `· ${entry.notes}` : ''}</p>
                </div>
                <button type="button" onClick={() => void deleteEntry(entry.id)} className="rounded-lg p-1.5 text-[#823b31] hover:bg-[#FBF1EF]">
                  <Trash2 size={15} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <EducationalNotice />
    </div>
  );
}
