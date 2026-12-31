import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Activity, ChevronDown, Dumbbell, Leaf, Plus, Scale, Trash2, Utensils } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  EmptyState,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatCard,
} from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { type SymptomLog, todayIso, type WeightLog } from '@/lib/types';

const PCOS_SYMPTOMS = [
  'Irregular cycles',
  'Acne or skin changes',
  'Hair thinning or growth',
  'Pelvic discomfort',
  'Fatigue',
  'Mood changes',
  'Bloating',
  'Sleep disruption',
];

const PCOS_FAQS = [
  {
    q: 'What is the difference between PCOS and PCOD?',
    a: 'PCOD (Polycystic Ovarian Disease) and PCOS (Polycystic Ovary Syndrome) are related terms often used interchangeably in everyday conversation. Clinicians evaluate symptoms, cycle history, and lab or ultrasound findings individually before making any diagnosis.',
  },
  {
    q: 'Can this app diagnose PCOS or PCOD?',
    a: 'No. Nourish Her is an educational wellness companion for personal symptom tracking and lifestyle reflection. Always consult a qualified gynecologist or endocrinologist for evaluation and medical care.',
  },
  {
    q: 'Why do balanced meals and gentle movement help?',
    a: 'Pairing fibre, protein, and healthy fats helps support steadier energy throughout the day. Regular walking, yoga, and gradual strength training are commonly recommended supportive habits alongside medical guidance.',
  },
  {
    q: 'Is weight tracking required?',
    a: 'No. Weight tracking is completely optional and turned off by default. Many women find tracking energy, cycle patterns, sleep, and symptoms more informative than focusing on weight alone.',
  },
];

export default function Pcos() {
  const { user, updateProfile } = useAuth();
  const { t } = useI18n();
  const [symptoms, setSymptoms] = useState<SymptomLog[]>([]);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [logDate, setLogDate] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const [weightVal, setWeightVal] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, wRes] = await Promise.all([
        apiFetch<{ success: boolean; entries: SymptomLog[] }>('/api/symptoms?domain=pcos'),
        apiFetch<{ success: boolean; entries: WeightLog[] }>('/api/weights'),
      ]);
      setSymptoms(sRes.entries);
      setWeights(wRes.entries);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const saveSymptom = async (e: FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/symptoms', {
        method: 'POST',
        body: JSON.stringify({
          domain: 'pcos',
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

  const deleteSymptom = async (id: string) => {
    await apiFetch(`/api/symptoms/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const saveWeight = async (e: FormEvent) => {
    e.preventDefault();
    if (!weightVal) return;
    await apiFetch('/api/weights', {
      method: 'POST',
      body: JSON.stringify({ logDate: todayIso(), weight: Number(weightVal), unit: weightUnit }),
    });
    setWeightVal('');
    await loadData();
  };

  const deleteWeight = async (id: string) => {
    await apiFetch(`/api/weights/${id}`, { method: 'DELETE' });
    await loadData();
  };

  if (!user?.pcosOptIn) {
    return (
      <div className="page-enter">
        <div className="rounded-3xl border border-[#D5DCCB] bg-[#E8EBDD] p-8 md:p-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5E6E61]">
            {t('pcos.eyebrow')}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-[#35483B] md:text-5xl">
            {t('pcos.optInTitle')}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#5E6E61]">{t('pcos.desc')}</p>
          <div className="mt-7">
            <SageButton onClick={() => void updateProfile({ pcosOptIn: true })}>
              <Activity size={16} /> {t('pcos.optInBtn')}
            </SageButton>
          </div>
        </div>
        <EducationalNotice />
      </div>
    );
  }

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('pcos.eyebrow')}
        title={t('pcos.title')}
        description={t('pcos.desc')}
        action={
          <SageButton variant="outline" onClick={() => void updateProfile({ pcosOptIn: false })}>
            {t('pcos.pauseBtn')}
          </SageButton>
        }
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('pcos.symptomTracker')} value={String(symptoms.length)} detail="Saved entries" tone="soft" icon={Activity} />
        <StatCard
          label={t('pcos.weightTracker')}
          value={user.weightTrackingEnabled && weights[0] ? `${weights[0].weight} ${weights[0].unit}` : '—'}
          detail={user.weightTrackingEnabled ? `${weights.length} logged` : 'Optional & paused'}
          tone="beige"
          icon={Scale}
        />
        <StatCard
          label="Latest entry"
          value={symptoms[0]?.logDate || t('common.notSet')}
          detail="Synced to your account"
          tone="white"
          icon={Leaf}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <form onSubmit={saveSymptom} className="sage-card p-6 md:p-7">
          <h3 className="font-display text-2xl text-[#35483B]">{t('pcos.symptomTracker')}</h3>
          <div className="mt-4">
            <label htmlFor="pcos-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
            <input id="pcos-date" type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="sage-input max-w-xs" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {PCOS_SYMPTOMS.map((s) => {
              const active = selected.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelected((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s])}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]' : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#5E6E61]'
                  }`}
                >
                  {s}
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
          <h3 className="font-display text-2xl">Personal log history</h3>
          <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto">
            {symptoms.length === 0 ? (
              <p className="rounded-xl bg-[#425748] p-4 text-xs text-[#C8D3C4]">{t('common.noEntries')}</p>
            ) : (
              symptoms.map((entry) => (
                <div key={entry.id} className="rounded-xl bg-[#425748] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold">{entry.symptoms.join(' · ')}</p>
                      <p className="mt-0.5 text-[11px] text-[#C8D3C4]">{entry.logDate}</p>
                      {entry.notes && <p className="mt-1 text-xs text-[#DCE3D8]">{entry.notes}</p>}
                    </div>
                    <button type="button" onClick={() => void deleteSymptom(entry.id)} className="rounded-lg p-1.5 text-[#C8D3C4] hover:bg-[#35483B]">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Optional Weight Tracker */}
      <section className="sage-card p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl text-[#35483B]">{t('pcos.weightTracker')}</h3>
            <p className="mt-1 text-xs text-[#5E6E61]">Completely optional — turn on only if useful to you.</p>
          </div>
          <SageButton
            variant={user.weightTrackingEnabled ? 'sage' : 'quiet'}
            onClick={() => void updateProfile({ weightTrackingEnabled: !user.weightTrackingEnabled })}
          >
            {user.weightTrackingEnabled ? 'Enabled' : 'Enable'}
          </SageButton>
        </div>

        {user.weightTrackingEnabled && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
            <form onSubmit={saveWeight} className="flex flex-wrap items-end gap-3 rounded-xl bg-[#F4F5ED] p-4">
              <div className="flex-1 min-w-[120px]">
                <label htmlFor="pcos-weight" className="mb-1 block text-xs font-semibold">Weight</label>
                <input id="pcos-weight" type="number" step="0.1" min="20" max="400" required value={weightVal} onChange={(e) => setWeightVal(e.target.value)} className="sage-input" />
              </div>
              <select value={weightUnit} onChange={(e) => setWeightUnit(e.target.value as 'kg' | 'lb')} className="sage-input w-24">
                <option value="kg">kg</option>
                <option value="lb">lb</option>
              </select>
              <SageButton type="submit">{t('common.save')}</SageButton>
            </form>
            <div>
              {weights.length === 0 ? (
                <EmptyState icon={Scale} title={t('common.noEntries')} />
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {weights.map((w) => (
                    <div key={w.id} className="flex items-center justify-between rounded-xl border border-[#E3E7DC] px-4 py-2.5 text-sm">
                      <span className="font-semibold">{w.weight} {w.unit}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#5E6E61]">{w.logDate}</span>
                        <button type="button" onClick={() => void deleteWeight(w.id)} className="text-[#823b31]"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Guidance Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="sage-card-soft p-6">
          <div className="flex items-center gap-2 text-[#35483B]">
            <Utensils size={18} />
            <h3 className="font-display text-2xl">{t('pcos.nutritionGuide')}</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm leading-6 text-[#5E6E61]">
            <li>• Pair high-fibre vegetables and whole grains with protein and healthy fats at meals.</li>
            <li>• Include vegetarian protein options like dal, chickpeas, paneer, tofu, curd, and nuts.</li>
            <li>• Consistent meal timing often helps support steadier energy and appetite.</li>
          </ul>
        </section>
        <section className="sage-card-beige p-6">
          <div className="flex items-center gap-2 text-[#35483B]">
            <Dumbbell size={18} />
            <h3 className="font-display text-2xl">{t('pcos.movementGuide')}</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm leading-6 text-[#5E6E61]">
            <li>• Short daily walks after meals can be a calm, sustainable routine.</li>
            <li>• Gentle strength training 2–3 times a week supports overall metabolic health.</li>
            <li>• Restorative yoga and stretching help ease stress and support sleep.</li>
          </ul>
        </section>
      </div>

      {/* FAQs */}
      <section className="sage-card p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('pcos.faqTitle')}</h3>
        <div className="divide-y divide-[#E3E7DC]">
          {PCOS_FAQS.map((item, idx) => (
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
              {openFaq === idx && (
                <p className="mt-2 text-sm leading-6 text-[#5E6E61]">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <EducationalNotice />
    </div>
  );
}
