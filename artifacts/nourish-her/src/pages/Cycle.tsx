import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Droplets,
  Dumbbell,
  Edit3,
  Leaf,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  EmptyState,
  ErrorBanner,
  ModalDialog,
  SageButton,
  SectionTitle,
  StatCard,
  StatusPill,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import {
  type CycleEntry,
  type CyclePhaseKey,
  type CycleSummary,
  type SymptomLog,
  todayIso,
} from '@/lib/types';

const PHASE_KEYS: CyclePhaseKey[] = ['menstrual', 'follicular', 'ovulation', 'luteal'];

const PHASE_GUIDANCE: Record<
  CyclePhaseKey,
  { nutrition: string; hydration: string; movement: string; selfCare: string; dot: string }
> = {
  menstrual: {
    nutrition: 'Warm, iron-rich foods like lentils, spinach, dates, and whole grains.',
    hydration: 'Steady water and warm herbal infusions through the day.',
    movement: 'Gentle walking, stretching, or restorative yoga.',
    selfCare: 'Warmth, rest, and lighter daily expectations.',
    dot: 'bg-[#A87562]',
  },
  follicular: {
    nutrition: 'Fresh vegetables, legumes, sprouts, fruits, and quality protein.',
    hydration: 'Consistent water intake alongside fresh seasonal foods.',
    movement: 'Gradually build strength, mobility, or brisk walks.',
    selfCare: 'Plan new routines while energy may feel steadier.',
    dot: 'bg-[#35483B]',
  },
  ovulation: {
    nutrition: 'High-fibre vegetables, balanced fats, seeds, and protein.',
    hydration: 'Hydrate before and after active movement.',
    movement: 'Enjoy moderate cardio, strength, or group activity if comfortable.',
    selfCare: 'Prioritize calm focus and clear boundaries.',
    dot: 'bg-[#C4A876]',
  },
  luteal: {
    nutrition: 'Complex carbohydrates, magnesium-rich seeds, nuts, and balanced meals.',
    hydration: 'Keep water nearby to help ease bloating and fatigue.',
    movement: 'Moderate strength, yoga, or gentle evening walks.',
    selfCare: 'Earlier wind-down routines and extra rest.',
    dot: 'bg-[#8F9A8A]',
  },
};

const SYMPTOM_OPTIONS = [
  'Cramps',
  'Fatigue',
  'Bloating',
  'Headache',
  'Lower back ache',
  'Breast tenderness',
  'Mood changes',
  'Food cravings',
];

const MOOD_OPTIONS = ['Calm', 'Energized', 'Tired', 'Sensitive', 'Balanced', 'Low'];

function monthCells(monthDate: Date): Array<Date | null> {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const leading = (first.getDay() + 6) % 7;
  const total = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  return Array.from({ length: leading + total }, (_, i) =>
    i < leading ? null : new Date(monthDate.getFullYear(), monthDate.getMonth(), i - leading + 1),
  );
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Cycle() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<CycleEntry[]>([]);
  const [summary, setSummary] = useState<CycleSummary | null>(null);
  const [symptomLogs, setSymptomLogs] = useState<SymptomLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePhase, setActivePhase] = useState<CyclePhaseKey>('menstrual');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Cycle modal form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CycleEntry | null>(null);
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState('');
  const [flow, setFlow] = useState<'spotting' | 'light' | 'medium' | 'heavy'>('medium');
  const [mood, setMood] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Symptom quick log
  const [symDate, setSymDate] = useState(todayIso());
  const [symSelected, setSymSelected] = useState<string[]>([]);
  const [symMood, setSymMood] = useState('');
  const [symSeverity, setSymSeverity] = useState(2);
  const [symNotes, setSymNotes] = useState('');
  const [symSaving, setSymSaving] = useState(false);
  const [symSuccess, setSymSuccess] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [cycleRes, symRes] = await Promise.all([
        apiFetch<{ success: boolean; entries: CycleEntry[]; summary: CycleSummary }>('/api/cycles'),
        apiFetch<{ success: boolean; entries: SymptomLog[] }>('/api/symptoms?domain=cycle'),
      ]);
      setEntries(cycleRes.entries);
      setSummary(cycleRes.summary);
      setSymptomLogs(symRes.entries);
      if (cycleRes.summary.estimatedPhase) {
        setActivePhase(cycleRes.summary.estimatedPhase);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setStartDate(presetDate || todayIso());
    setEndDate('');
    setFlow('medium');
    setMood('');
    setSelectedSymptoms([]);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (entry: CycleEntry) => {
    setEditing(entry);
    setStartDate(entry.startDate);
    setEndDate(entry.endDate || '');
    setFlow(entry.flow);
    setMood(entry.mood || '');
    setSelectedSymptoms(entry.symptoms || []);
    setNotes(entry.notes || '');
    setModalOpen(true);
  };

  const saveCycleEntry = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        startDate,
        endDate: endDate || null,
        flow,
        mood,
        symptoms: selectedSymptoms,
        notes: notes.trim(),
      };
      if (editing) {
        await apiFetch(`/api/cycles/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/cycles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const deleteCycleEntry = async (id: string) => {
    if (!window.confirm(t('common.deleteConfirm'))) return;
    try {
      await apiFetch(`/api/cycles/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const saveSymptomLog = async (e: FormEvent) => {
    e.preventDefault();
    if (symSelected.length === 0) return;
    setSymSaving(true);
    setSymSuccess('');
    setError('');
    try {
      await apiFetch('/api/symptoms', {
        method: 'POST',
        body: JSON.stringify({
          domain: 'cycle',
          logDate: symDate,
          symptoms: symSelected,
          mood: symMood,
          severity: symSeverity,
          notes: symNotes.trim(),
        }),
      });
      setSymSelected([]);
      setSymNotes('');
      setSymMood('');
      setSymSuccess(t('common.saved'));
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSymSaving(false);
    }
  };

  const deleteSymptomLog = async (id: string) => {
    try {
      await apiFetch(`/api/symptoms/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const isPeriodDay = (iso: string) =>
    entries.some((e) => {
      if (e.endDate) return iso >= e.startDate && iso <= e.endDate;
      return iso === e.startDate;
    });

  const isEstimatedPeriodDay = (iso: string) => {
    if (!summary?.estimatedNextPeriodDate) return false;
    const end = summary.estimatedNextPeriodEnd || summary.estimatedNextPeriodDate;
    return iso >= summary.estimatedNextPeriodDate && iso <= end;
  };

  const cells = monthCells(calendarMonth);
  const phaseInfo = PHASE_GUIDANCE[activePhase];

  return (
    <div className="page-enter">
      <SectionTitle
        eyebrow={t('cycle.eyebrow')}
        title={t('cycle.title')}
        description={t('cycle.desc')}
        action={
          <SageButton onClick={() => openCreate()}>
            <Plus size={16} /> {t('cycle.logPeriod')}
          </SageButton>
        }
      />

      <ErrorBanner message={error} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('cycle.avgCycle')}
          value={summary?.averageCycleLength ? `${summary.averageCycleLength} ${t('cycle.days')}` : '—'}
          detail={`${summary?.totalLogged ?? 0} logged cycles`}
          tone="white"
          icon={CalendarDays}
        />
        <StatCard
          label={t('cycle.avgPeriod')}
          value={summary?.averagePeriodDuration ? `${summary.averagePeriodDuration} ${t('cycle.days')}` : '—'}
          detail="From logged start & end dates"
          tone="soft"
          icon={Droplets}
        />
        <StatCard
          label={t('cycle.estNext')}
          value={summary?.estimatedNextPeriodDate || t('common.notSet')}
          detail={t('common.estimateLabel')}
          tone="beige"
          icon={CalendarDays}
        />
        <StatCard
          label={t('cycle.currentPhase')}
          value={summary?.estimatedPhase ? t(`cycle.${summary.estimatedPhase}`) : t('common.notSet')}
          detail={
            summary?.currentCycleDay ? `Cycle day ${summary.currentCycleDay} (est.)` : t('common.noEntries')
          }
          tone="forest"
          icon={Leaf}
        />
      </div>

      {/* Calendar & Phases */}
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="sage-card p-6 md:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#667867]">
                {t('cycle.calendar')}
              </p>
              <h3 className="mt-1 font-display text-2xl text-[#35483B]">
                {new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(
                  calendarMonth,
                )}
              </h3>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                }
                className="rounded-lg border border-[#D9DFD1] p-2 hover:bg-[#E8EBDD]"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                }
                className="rounded-lg border border-[#D9DFD1] p-2 hover:bg-[#E8EBDD]"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-[#667867]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d} className="py-1.5">{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} />;
              const iso = toIso(day);
              const logged = isPeriodDay(iso);
              const est = !logged && isEstimatedPeriodDay(iso);
              const isToday = iso === todayIso();
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => openCreate(iso)}
                  className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-semibold ${
                    logged
                      ? 'bg-[#35483B] text-[#FAF8F1]'
                      : est
                        ? 'border border-dashed border-[#A7B3A0] bg-[#E8EBDD] text-[#35483B]'
                        : isToday
                          ? 'border border-[#35483B] bg-[#FAF8F1] text-[#35483B]'
                          : 'bg-[#FAF8F1] text-[#5E6E61] hover:bg-[#E8EBDD]/60'
                  }`}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5E6E61]">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#35483B]" /> Logged period
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full border border-dashed border-[#5E6E61] bg-[#E8EBDD]" /> Estimated upcoming ({t('common.estimateLabel')})
            </span>
          </div>
        </section>

        <section className="sage-card-soft p-6 md:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5E6E61]">
            {t('cycle.phases')}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {PHASE_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActivePhase(k)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                  activePhase === k
                    ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                    : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#35483B] hover:border-[#A7B3A0]'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${activePhase === k ? 'bg-[#E8EBDD]' : PHASE_GUIDANCE[k].dot}`} />
                {t(`cycle.${k}`)}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {[
              { icon: Utensils, label: t('nav.nutrition'), text: phaseInfo.nutrition },
              { icon: Droplets, label: t('nutr.waterToday'), text: phaseInfo.hydration },
              { icon: Dumbbell, label: t('nav.fitness'), text: phaseInfo.movement },
              { icon: Leaf, label: t('rem.cat.self_care'), text: phaseInfo.selfCare },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="rounded-xl bg-[#FAF8F1] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#35483B]">
                  <Icon size={14} /> {label}
                </div>
                <p className="mt-1 text-xs leading-5 text-[#5E6E61]">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Cycle History */}
      <section className="sage-card mt-6 p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-2xl text-[#35483B]">{t('cycle.history')}</h3>
          <SageButton variant="quiet" onClick={() => openCreate()}>
            <Plus size={15} /> {t('common.add')}
          </SageButton>
        </div>

        {loading ? (
          <p className="text-sm text-[#5E6E61]">{t('common.loading')}</p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t('common.noEntries')}
            description="Log your first period start date to begin seeing your cycle history and estimates."
          />
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const duration = entry.endDate
                ? Math.max(
                    1,
                    Math.round(
                      (new Date(entry.endDate).getTime() - new Date(entry.startDate).getTime()) /
                        86_400_000,
                    ) + 1,
                  )
                : null;
              return (
                <article
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#35483B]">
                        {entry.startDate} {entry.endDate ? `→ ${entry.endDate}` : ''}
                      </p>
                      {duration && <StatusPill tone="soft">{duration} {t('cycle.days')}</StatusPill>}
                      <StatusPill tone="beige">{entry.flow}</StatusPill>
                      {entry.mood && <StatusPill tone="sage">{entry.mood}</StatusPill>}
                    </div>
                    {entry.symptoms.length > 0 && (
                      <p className="mt-1.5 text-xs text-[#5E6E61]">
                        {entry.symptoms.join(' · ')}
                      </p>
                    )}
                    {entry.notes && (
                      <p className="mt-1 text-xs leading-5 text-[#667867]">{entry.notes}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D9DFD1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#35483B] hover:border-[#35483B]"
                    >
                      <Edit3 size={13} /> {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteCycleEntry(entry.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DFB9B3] bg-[#FBF1EF] px-3 py-1.5 text-xs font-semibold text-[#823b31] hover:bg-[#F5E0DC]"
                    >
                      <Trash2 size={13} /> {t('common.delete')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Symptom Logging */}
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <form onSubmit={saveSymptomLog} className="sage-card p-6 md:p-7">
          <div className="mb-4 flex items-center gap-2.5">
            <ClipboardList size={19} className="text-[#35483B]" />
            <h3 className="font-display text-2xl text-[#35483B]">{t('cycle.addSymptom')}</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="csym-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
              <input id="csym-date" type="date" value={symDate} onChange={(e) => setSymDate(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="csym-mood" className="mb-1 block text-xs font-semibold">{t('cycle.mood')}</label>
              <select id="csym-mood" value={symMood} onChange={(e) => setSymMood(e.target.value)} className="sage-input">
                <option value="">{t('common.optional')}</option>
                {MOOD_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="csym-sev" className="mb-1 block text-xs font-semibold">{t('cycle.severity')} (1–5)</label>
              <input id="csym-sev" type="number" min={1} max={5} value={symSeverity} onChange={(e) => setSymSeverity(Number(e.target.value))} className="sage-input" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((s) => {
              const active = symSelected.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setSymSelected((prev) =>
                      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                    )
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                      : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#5E6E61] hover:border-[#A7B3A0]'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>

          <textarea
            rows={2}
            value={symNotes}
            onChange={(e) => setSymNotes(e.target.value)}
            placeholder={t('common.notes')}
            className="sage-input mt-4"
          />

          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#35483B]">{symSuccess}</span>
            <SageButton type="submit" disabled={symSaving || symSelected.length === 0}>
              {symSaving ? t('common.saving') : t('common.save')}
            </SageButton>
          </div>
        </form>

        <section className="sage-card-forest p-6 md:p-7">
          <h3 className="font-display text-2xl">{t('cycle.symptomLog')}</h3>
          <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {symptomLogs.length === 0 ? (
              <p className="rounded-xl bg-[#425748] p-4 text-xs text-[#C8D3C4]">
                {t('common.noEntries')}
              </p>
            ) : (
              symptomLogs.map((log) => (
                <div key={log.id} className="rounded-xl bg-[#425748] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#FAF8F1]">{log.symptoms.join(' · ')}</p>
                      <p className="mt-0.5 text-[11px] text-[#C8D3C4]">
                        {log.logDate} {log.mood ? `· ${log.mood}` : ''} · {log.severity}/5
                      </p>
                      {log.notes && <p className="mt-1 text-xs text-[#DCE3D8]">{log.notes}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={t('common.delete')}
                      onClick={() => void deleteSymptomLog(log.id)}
                      className="rounded-lg p-1.5 text-[#C8D3C4] hover:bg-[#35483B] hover:text-[#FAF8F1]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <EducationalNotice />

      <ModalDialog
        open={modalOpen}
        title={editing ? t('cycle.editPeriod') : t('cycle.logPeriod')}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={saveCycleEntry} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="m-start" className="mb-1 block text-xs font-semibold">{t('cycle.startDate')}</label>
              <input id="m-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="m-end" className="mb-1 block text-xs font-semibold">{t('cycle.endDate')} ({t('common.optional')})</label>
              <input id="m-end" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="sage-input" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="m-flow" className="mb-1 block text-xs font-semibold">{t('cycle.flow')}</label>
              <select id="m-flow" value={flow} onChange={(e) => setFlow(e.target.value as typeof flow)} className="sage-input">
                <option value="spotting">Spotting</option>
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="heavy">Heavy</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-mood" className="mb-1 block text-xs font-semibold">{t('cycle.mood')}</label>
              <select id="m-mood" value={mood} onChange={(e) => setMood(e.target.value)} className="sage-input">
                <option value="">{t('common.optional')}</option>
                {MOOD_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold">{t('cycle.symptoms')}</p>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOM_OPTIONS.map((s) => {
                const active = selectedSymptoms.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setSelectedSymptoms((prev) =>
                        prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      active
                        ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                        : 'border-[#CFD6C7] bg-[#FFFFFF] text-[#5E6E61]'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="m-notes" className="mb-1 block text-xs font-semibold">{t('common.notes')}</label>
            <textarea id="m-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="sage-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SageButton variant="outline" onClick={() => setModalOpen(false)}>{t('common.cancel')}</SageButton>
            <SageButton type="submit" disabled={saving}>{saving ? t('common.saving') : t('common.save')}</SageButton>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
