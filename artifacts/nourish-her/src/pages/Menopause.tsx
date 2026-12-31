import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ChevronDown, HeartPulse, Moon, Plus, SunMedium, Trash2, Utensils } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatCard,
} from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { type SymptomLog, todayIso } from '@/lib/types';

const MENOPAUSE_EXPERIENCES = [
  'Hot flashes',
  'Night sweats',
  'Sleep changes',
  'Mood shifts',
  'Fatigue',
  'Focus changes',
  'Joint or body aches',
  'Dry skin',
];

const MENO_FAQS = [
  {
    q: 'What is perimenopause vs. menopause?',
    a: 'Perimenopause is the transitional phase when cycles and hormones may begin to fluctuate. Menopause is clinically defined after 12 consecutive months without a menstrual period.',
  },
  {
    q: 'Which nutrition habits are generally supportive?',
    a: 'Balanced plates with calcium-rich foods (like curd, sesame seeds, ragi, leafy greens), protein, fibre, and steady hydration support bone health, energy, and overall comfort.',
  },
  {
    q: 'How can I support better sleep during this transition?',
    a: 'Keeping the bedroom cool, layering breathable fabrics, keeping a consistent bedtime, and avoiding heavy late meals or caffeine can help ease night waking.',
  },
];

export default function Menopause() {
  const { user, updateProfile } = useAuth();
  const { t } = useI18n();
  const [entries, setEntries] = useState<SymptomLog[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [logDate, setLogDate] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; entries: SymptomLog[] }>(
        '/api/symptoms?domain=menopause',
      );
      setEntries(res.entries);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const saveEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/symptoms', {
        method: 'POST',
        body: JSON.stringify({
          domain: 'menopause',
          logDate,
          symptoms: selected,
          severity: 2,
          notes: notes.trim(),
        }),
      });
      setSelected([]);
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id: string) => {
    await apiFetch(`/api/symptoms/${id}`, { method: 'DELETE' });
    await loadData();
  };

  if (!user?.menopauseOptIn) {
    return (
      <div className="page-enter">
        <div className="rounded-3xl border border-[#D5C9B8] bg-[#F1EBE1] p-8 md:p-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5E6E61]">
            {t('meno.eyebrow')}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-[#35483B] md:text-5xl">
            {t('meno.title')}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#5E6E61]">{t('meno.desc')}</p>
          <div className="mt-7">
            <SageButton onClick={() => void updateProfile({ menopauseOptIn: true })}>
              <SunMedium size={16} /> {t('meno.optInBtn')}
            </SageButton>
          </div>
        </div>
        <EducationalNotice />
      </div>
    );
  }

  const uniqueCount = new Set(entries.flatMap((e) => e.symptoms)).size;

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('meno.eyebrow')}
        title={t('meno.title')}
        description={t('meno.desc')}
        action={
          <SageButton variant="outline" onClick={() => void updateProfile({ menopauseOptIn: false })}>
            {t('meno.pauseBtn')}
          </SageButton>
        }
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Check-ins" value={String(entries.length)} detail="Saved to your account" tone="beige" icon={SunMedium} />
        <StatCard label="Unique experiences" value={String(uniqueCount)} detail="Noted over time" tone="soft" icon={HeartPulse} />
        <StatCard label="Latest check-in" value={entries[0]?.logDate || t('common.notSet')} detail="Personal timeline" tone="white" icon={Moon} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <form onSubmit={saveEntry} className="sage-card p-6 md:p-7">
          <h3 className="font-display text-2xl text-[#35483B]">{t('meno.experiences')}</h3>
          <div className="mt-4">
            <label htmlFor="meno-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
            <input id="meno-date" type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="sage-input max-w-xs" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {MENOPAUSE_EXPERIENCES.map((exp) => {
              const active = selected.includes(exp);
              return (
                <button
                  key={exp}
                  type="button"
                  onClick={() => setSelected((prev) => prev.includes(exp) ? prev.filter((x) => x !== exp) : [...prev, exp])}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]' : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#5E6E61]'
                  }`}
                >
                  {exp}
                </button>
              );
            })}
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('common.notes')}
            className="sage-input mt-4"
          />
          <div className="mt-4 flex justify-end">
            <SageButton type="submit" disabled={saving || selected.length === 0}>
              <Plus size={15} /> {t('common.save')}
            </SageButton>
          </div>
        </form>

        <section className="sage-card-forest p-6 md:p-7">
          <h3 className="font-display text-2xl">Personal notes & history</h3>
          <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto">
            {entries.length === 0 ? (
              <p className="rounded-xl bg-[#425748] p-4 text-xs text-[#C8D3C4]">{t('common.noEntries')}</p>
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="rounded-xl bg-[#425748] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold">{entry.symptoms.join(' · ')}</p>
                      <p className="mt-0.5 text-[11px] text-[#C8D3C4]">{entry.logDate}</p>
                      {entry.notes && <p className="mt-1 text-xs text-[#DCE3D8]">{entry.notes}</p>}
                    </div>
                    <button type="button" onClick={() => void deleteEntry(entry.id)} className="rounded-lg p-1.5 text-[#C8D3C4] hover:bg-[#35483B]">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="sage-card-soft p-6">
          <div className="flex items-center gap-2 text-[#35483B]">
            <Utensils size={18} />
            <h3 className="font-display text-2xl">General nutrition guidance</h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-[#5E6E61]">
            <li>• Prioritize calcium & vitamin D sources alongside protein to support bone and muscle strength.</li>
            <li>• Add whole grains, legumes, flax/sesame seeds, and leafy greens for fibre and steadier comfort.</li>
            <li>• Reduce overly spicy foods or late caffeine if they coincide with hot flashes or sleep disruption.</li>
          </ul>
        </section>
        <section className="sage-card-beige p-6">
          <div className="flex items-center gap-2 text-[#35483B]">
            <Moon size={18} />
            <h3 className="font-display text-2xl">{t('meno.sleepWellness')}</h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-[#5E6E61]">
            <li>• Keep a cool, calm sleep environment with breathable cotton bedding.</li>
            <li>• Pair short daily walks or light strength sessions with gentle evening breathing.</li>
            <li>• Bring your saved symptom notes to medical visits for clearer conversations.</li>
          </ul>
        </section>
      </div>

      <section className="sage-card p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('meno.faqTitle')}</h3>
        <div className="divide-y divide-[#E3E7DC]">
          {MENO_FAQS.map((item, idx) => (
            <div key={item.q} className="py-3">
              <button
                type="button"
                aria-expanded={openFaq === idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-[#35483B]"
              >
                <span>{item.q}</span>
                <ChevronDown size={16} className={`shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <p className="mt-2 text-sm leading-6 text-[#5E6E61]">{item.a}</p>}
            </div>
          ))}
        </div>
      </section>

      <EducationalNotice />
    </div>
  );
}
