import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, Clock3, Droplets, ShieldCheck } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatusPill,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import type { HygienePreferences } from '@/lib/types';

const PRODUCTS = [
  {
    title: 'Sanitary pads',
    safe: 'Choose absorbency that matches your flow and wash hands before and after changing.',
    change: 'Change every 4–6 hours or sooner if damp or uncomfortable. Wrap before disposing in a bin.',
  },
  {
    title: 'Tampons',
    safe: 'Use the lowest absorbency that fits your flow. Never use more than one at once.',
    change: 'Change every 4–8 hours and never exceed 8 hours. Do not flush.',
  },
  {
    title: 'Menstrual cups',
    safe: 'Follow the manufacturer fit and hygiene instructions; stop if persistently painful.',
    change: 'Empty according to flow (up to 8–12 hours per maker guidance). Sanitize between cycles.',
  },
  {
    title: 'Cloth pads & period underwear',
    safe: 'Rinse in cool water after use and wash thoroughly with gentle detergent.',
    change: 'Dry completely in sunlight or good airflow before storing or reusing.',
  },
];

const CHECKLIST = [
  { id: 'hands', label: 'Wash hands before and after changing products' },
  { id: 'change', label: 'Change or empty products at comfortable intervals' },
  { id: 'unscented', label: 'Choose gentle, unscented external care only' },
  { id: 'disposal', label: 'Wrap and dispose of used disposables responsibly' },
  { id: 'breathable', label: 'Wear clean, breathable cotton underwear' },
  { id: 'notice', label: 'Note any unusual odour, itching, or severe discomfort' },
];

const MYTHS = [
  {
    myth: 'You should wash inside the vagina with soap during your period.',
    fact: 'The vagina is self-cleaning. Only wash the external vulva gently with water or mild unscented cleanser.',
  },
  {
    myth: 'Using a pad or cup stops you from doing gentle exercise.',
    fact: 'Light walking, stretching, or comfortable movement is safe during menstruation if your body feels up to it.',
  },
  {
    myth: 'Period blood is "dirty" or toxic.',
    fact: 'Menstrual fluid is simply a normal mix of blood and uterine lining tissue — a natural biological process.',
  },
];

const FAQS = [
  {
    q: 'When should I speak with a clinician about menstrual hygiene symptoms?',
    a: 'Reach out if you experience persistent itching, unusual discharge or odour, fever, sudden dizziness, rashes, or unusually heavy bleeding.',
  },
  {
    q: 'Are scented pads or wipes safe?',
    a: 'Fragranced products can irritate sensitive skin for many people. Unscented, breathable options are generally gentler.',
  },
  {
    q: 'Can I link my changing interval to a reminder?',
    a: 'Yes! Set your preferred product and interval below, and you can also create scheduled menstrual hygiene reminders in the Smart Reminders section.',
  },
];

export default function Hygiene() {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState<HygienePreferences>({
    checklist: [],
    preferredProduct: '',
    reminderIntervalHours: 4,
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const loadPrefs = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; preferences: HygienePreferences }>(
        '/api/hygiene/preferences',
      );
      setPrefs(res.preferences);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  const toggleItem = async (id: string) => {
    const next = prefs.checklist.includes(id)
      ? prefs.checklist.filter((x) => x !== id)
      : [...prefs.checklist, id];
    setPrefs((p) => ({ ...p, checklist: next }));
    try {
      await apiFetch('/api/hygiene/preferences', {
        method: 'PUT',
        body: JSON.stringify({ checklist: next }),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const savePlan = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    try {
      await apiFetch('/api/hygiene/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          preferredProduct: prefs.preferredProduct,
          reminderIntervalHours: prefs.reminderIntervalHours,
        }),
      });
      setSavedMsg(t('common.saved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const pct = Math.round((prefs.checklist.length / CHECKLIST.length) * 100);

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('hyg.eyebrow')}
        title={t('hyg.title')}
        description={t('hyg.desc')}
      />

      <ErrorBanner message={error} />

      {/* Product Education */}
      <section>
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('hyg.products')}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {PRODUCTS.map((p) => (
            <article key={p.title} className="sage-card p-6">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-xl text-[#35483B]">{p.title}</h4>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E8EBDD] text-[#35483B]">
                  <Droplets size={17} />
                </span>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#5E6E61]">
                <strong className="text-[#35483B]">Safe use:</strong> {p.safe}
              </p>
              <p className="mt-2 text-xs leading-5 text-[#5E6E61]">
                <strong className="text-[#35483B]">Changing & care:</strong> {p.change}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Persisted Checklist & Plan */}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="sage-card p-6 md:p-7">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-2xl text-[#35483B]">{t('hyg.checklist')}</h3>
            <StatusPill tone="sage">{prefs.checklist.length}/{CHECKLIST.length}</StatusPill>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8EBDD]">
            <div className="h-full rounded-full bg-[#35483B] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-5 space-y-2.5">
            {CHECKLIST.map((item) => {
              const checked = prefs.checklist.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => void toggleItem(item.id)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm ${
                    checked
                      ? 'border-[#35483B] bg-[#E8EBDD] font-semibold text-[#26352B]'
                      : 'border-[#E3E7DC] bg-[#FAF8F1] text-[#5E6E61] hover:border-[#A7B3A0]'
                  }`}
                >
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                      checked ? 'bg-[#35483B] text-[#FAF8F1]' : 'border border-[#B7C0AF]'
                    }`}
                  >
                    {checked && <Check size={12} />}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="space-y-5">
          <form onSubmit={savePlan} className="sage-card-forest p-6 md:p-7">
            <div className="flex items-center gap-2">
              <Clock3 size={19} className="text-[#E8EBDD]" />
              <h3 className="font-display text-2xl">{t('hyg.planTitle')}</h3>
            </div>
            <div className="mt-5 space-y-3">
              <div>
                <label htmlFor="hyg-prod" className="mb-1 block text-xs font-semibold text-[#DCE3D8]">Product</label>
                <select
                  id="hyg-prod"
                  value={prefs.preferredProduct}
                  onChange={(e) => setPrefs((p) => ({ ...p, preferredProduct: e.target.value as HygienePreferences['preferredProduct'] }))}
                  className="sage-input"
                >
                  <option value="">{t('common.notSet')}</option>
                  <option value="pads">Sanitary pads</option>
                  <option value="tampons">Tampons</option>
                  <option value="cups">Menstrual cup</option>
                  <option value="cloth">Cloth pad / period underwear</option>
                </select>
              </div>
              <div>
                <label htmlFor="hyg-int" className="mb-1 block text-xs font-semibold text-[#DCE3D8]">Interval (hours)</label>
                <select
                  id="hyg-int"
                  value={prefs.reminderIntervalHours}
                  onChange={(e) => setPrefs((p) => ({ ...p, reminderIntervalHours: Number(e.target.value) }))}
                  className="sage-input"
                >
                  {[2, 4, 6, 8, 12].map((h) => (
                    <option key={h} value={h}>Every {h} hours</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E8EBDD]">{savedMsg}</span>
              <SageButton type="submit" variant="sage">{t('common.save')}</SageButton>
            </div>
          </form>

          <section className="sage-card-beige p-6">
            <div className="flex items-center gap-2 text-[#35483B]">
              <ShieldCheck size={18} />
              <h3 className="font-display text-xl">{t('hyg.whenToSeek')}</h3>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#5E6E61]">
              Seek medical advice for unusual discharge, persistent odour, severe pain, fever, rashes, or very heavy bleeding that disrupts daily life.
            </p>
          </section>
        </div>
      </div>

      {/* Myth vs Fact */}
      <section className="sage-card-soft p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('hyg.mythFact')}</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {MYTHS.map((m) => (
            <div key={m.myth} className="rounded-2xl bg-[#FAF8F1] p-4">
              <StatusPill tone="warn">Myth</StatusPill>
              <p className="mt-2 text-xs font-semibold leading-5 text-[#35483B]">{m.myth}</p>
              <div className="mt-3 border-t border-[#E3E7DC] pt-3">
                <StatusPill tone="sage">Fact</StatusPill>
                <p className="mt-2 text-xs leading-5 text-[#5E6E61]">{m.fact}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="sage-card p-6 md:p-7">
        <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('hyg.faqs')}</h3>
        <div className="divide-y divide-[#E3E7DC]">
          {FAQS.map((item, idx) => (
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
