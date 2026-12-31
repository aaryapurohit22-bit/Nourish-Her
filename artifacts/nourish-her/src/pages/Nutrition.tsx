import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Droplets, Leaf, Minus, Plus, Trash2, Utensils } from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EducationalNotice,
  EmptyState,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatusPill,
} from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { type HydrationLog, type MealLog, todayIso } from '@/lib/types';

interface MealSuggestion {
  title: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  description: string;
  isVegetarian: boolean;
  tags: string[];
}

const MEAL_SUGGESTIONS: MealSuggestion[] = [
  {
    title: 'Warm oats, curd, berries & flax seeds',
    mealType: 'breakfast',
    description: 'Balanced breakfast combining fibre, plant omega-3s, and protein.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Fibre'],
  },
  {
    title: 'Moong dal chilla with mint chutney',
    mealType: 'breakfast',
    description: 'Savory lentil crepe with vegetables and comforting spices.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Plant protein'],
  },
  {
    title: 'Spinach, lentil & quinoa bowl',
    mealType: 'lunch',
    description: 'Iron-rich greens, dal/lentils, lemon dressing, and roasted vegetables.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Iron-rich'],
  },
  {
    title: 'Chickpea & cucumber grain salad',
    mealType: 'lunch',
    description: 'Refreshing lunch with chickpeas, herbs, yoghurt, and seasonal colour.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Balanced'],
  },
  {
    title: 'Roasted makhana & seasonal fruit',
    mealType: 'snack',
    description: 'Light, crunchy snack paired with fruit for steady afternoon energy.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Quick'],
  },
  {
    title: 'Apple slices with almond or peanut butter',
    mealType: 'snack',
    description: 'Simple combination of fibre and satisfying healthy fats.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Portable'],
  },
  {
    title: 'Paneer or tofu vegetable stir-fry with millet',
    mealType: 'dinner',
    description: 'Calcium and protein-rich dinner with colourful steamed vegetables.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Calcium'],
  },
  {
    title: 'Warm khichdi with seasonal sabzi & ghee',
    mealType: 'dinner',
    description: 'Gentle, nourishing one-pot dinner suitable for lower-energy evenings.',
    isVegetarian: true,
    tags: ['Vegetarian', 'Gentle'],
  },
];

export default function Nutrition() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'breakfast' | 'lunch' | 'dinner' | 'snack'>('all');
  const [date, setDate] = useState(todayIso());
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isVegetarian, setIsVegetarian] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [mRes, hRes] = await Promise.all([
        apiFetch<{ success: boolean; entries: MealLog[] }>('/api/nutrition/meals'),
        apiFetch<{ success: boolean; entries: HydrationLog[] }>('/api/nutrition/hydration'),
      ]);
      setMeals(mRes.entries);
      setHydrationLogs(hRes.entries);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const todayGlasses = hydrationLogs.find((h) => h.logDate === todayIso())?.glasses ?? 0;

  const updateHydration = async (next: number) => {
    const safe = Math.max(0, Math.min(40, next));
    try {
      await apiFetch('/api/nutrition/hydration', {
        method: 'PUT',
        body: JSON.stringify({ logDate: todayIso(), glasses: safe }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const logMeal = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/nutrition/meals', {
        method: 'POST',
        body: JSON.stringify({
          logDate: date,
          mealType,
          title: title.trim(),
          description: description.trim(),
          isVegetarian,
          tags: isVegetarian ? ['Vegetarian'] : [],
        }),
      });
      setTitle('');
      setDescription('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const quickLogSuggestion = async (s: MealSuggestion) => {
    try {
      await apiFetch('/api/nutrition/meals', {
        method: 'POST',
        body: JSON.stringify({
          logDate: todayIso(),
          mealType: s.mealType,
          title: s.title,
          description: s.description,
          isVegetarian: s.isVegetarian,
          tags: s.tags,
        }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const deleteMeal = async (id: string) => {
    await apiFetch(`/api/nutrition/meals/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const shownSuggestions =
    filterType === 'all'
      ? MEAL_SUGGESTIONS
      : MEAL_SUGGESTIONS.filter((m) => m.mealType === filterType);

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('nutr.eyebrow')}
        title={t('nutr.title')}
        description={t('nutr.desc')}
      />

      <ErrorBanner message={error} />

      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        {/* Health Profile Context */}
        <section className="sage-card p-6 md:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#667867]">
            {t('nutr.profileTitle')}
          </p>
          <h3 className="mt-1 font-display text-2xl text-[#35483B]">{t('nutr.healthyInfo')}</h3>
          <p className="mt-2 text-sm leading-6 text-[#5E6E61]">
            A balanced plate combines colourful vegetables, fibre-rich grains, plant or animal protein, and healthy fats — without rigid calorie restriction.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F4F5ED] p-3">
              <p className="text-[10px] font-bold uppercase text-[#667867]">{t('nutr.age')}</p>
              <p className="mt-1 text-sm font-bold">{user?.age ?? t('common.notSet')}</p>
            </div>
            <div className="rounded-xl bg-[#F4F5ED] p-3">
              <p className="text-[10px] font-bold uppercase text-[#667867]">{t('nutr.bmi')}</p>
              <p className="mt-1 text-sm font-bold">{user?.bmi ?? t('common.notSet')}</p>
            </div>
            <div className="rounded-xl bg-[#F4F5ED] p-3">
              <p className="text-[10px] font-bold uppercase text-[#667867]">{t('cycle.phases')}</p>
              <p className="mt-1 text-sm font-bold">{user?.cyclePhase ? t(`cycle.${user.cyclePhase}`) : t('common.notSet')}</p>
            </div>
            <div className="rounded-xl bg-[#F4F5ED] p-3">
              <p className="text-[10px] font-bold uppercase text-[#667867]">{t('nutr.vegetarianOnly')}</p>
              <p className="mt-1 text-sm font-bold">Included</p>
            </div>
          </div>
        </section>

        {/* Hydration Card */}
        <section className="sage-card-soft p-6 md:p-7">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5E6E61]">
                {t('nutr.waterToday')}
              </p>
              <h3 className="mt-1.5 font-display text-4xl text-[#35483B]">
                {todayGlasses} <span className="text-lg font-sans font-medium text-[#5E6E61]">{t('dash.glasses')}</span>
              </h3>
            </div>
            <Droplets size={22} className="text-[#35483B]" />
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              disabled={todayGlasses === 0}
              aria-label="Remove one glass"
              onClick={() => void updateHydration(todayGlasses - 1)}
              className="grid h-11 w-11 place-items-center rounded-xl border border-[#C6D2BF] bg-[#FAF8F1] text-[#35483B] hover:bg-[#FFFFFF] disabled:opacity-40"
            >
              <Minus size={18} />
            </button>
            <div className="flex-1 rounded-xl bg-[#FAF8F1] px-4 py-2.5 text-center text-xs font-semibold text-[#5E6E61]">
              {todayIso()}
            </div>
            <button
              type="button"
              aria-label="Add one glass"
              onClick={() => void updateHydration(todayGlasses + 1)}
              className="grid h-11 w-11 place-items-center rounded-xl bg-[#35483B] text-[#FAF8F1] hover:bg-[#26352B]"
            >
              <Plus size={18} />
            </button>
          </div>
          {hydrationLogs.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {hydrationLogs.slice(0, 5).map((h) => (
                <StatusPill key={h.id} tone="beige">
                  {h.logDate.slice(5)}: {h.glasses}
                </StatusPill>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Meal Logging + History */}
      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={logMeal} className="sage-card p-6 md:p-7">
          <div className="mb-4 flex items-center gap-2 text-[#35483B]">
            <Utensils size={19} />
            <h3 className="font-display text-2xl">{t('nutr.logMeal')}</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nutr-date" className="mb-1 block text-xs font-semibold">{t('common.date')}</label>
              <input id="nutr-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sage-input" />
            </div>
            <div>
              <label htmlFor="nutr-type" className="mb-1 block text-xs font-semibold">{t('nutr.mealType')}</label>
              <select id="nutr-type" value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="sage-input">
                <option value="breakfast">{t('nutr.breakfast')}</option>
                <option value="lunch">{t('nutr.lunch')}</option>
                <option value="dinner">{t('nutr.dinner')}</option>
                <option value="snack">{t('nutr.snack')}</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor="nutr-title" className="mb-1 block text-xs font-semibold">{t('nutr.mealTitle')}</label>
            <input id="nutr-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dal khichdi with vegetables" className="sage-input" />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('common.notes')}
            className="sage-input mt-3"
          />
          <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#35483B]">
            <input type="checkbox" checked={isVegetarian} onChange={(e) => setIsVegetarian(e.target.checked)} className="h-4 w-4 accent-[#35483B]" />
            {t('nutr.vegetarian')}
          </label>
          <div className="mt-4 flex justify-end">
            <SageButton type="submit" disabled={saving}>
              <Plus size={15} /> {t('common.save')}
            </SageButton>
          </div>
        </form>

        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('nutr.mealHistory')}</h3>
          {meals.length === 0 ? (
            <EmptyState icon={Utensils} title={t('common.noEntries')} />
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {meals.map((meal) => (
                <article key={meal.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#35483B]">{meal.title}</p>
                      <StatusPill tone="soft">{t(`nutr.${meal.mealType}`)}</StatusPill>
                      {meal.isVegetarian && <StatusPill tone="sage">Veg</StatusPill>}
                    </div>
                    <p className="mt-1 text-xs text-[#5E6E61]">{meal.logDate}</p>
                    {meal.description && <p className="mt-1 text-xs text-[#667867]">{meal.description}</p>}
                  </div>
                  <button type="button" onClick={() => void deleteMeal(meal.id)} className="rounded-lg p-1.5 text-[#823b31] hover:bg-[#FBF1EF]">
                    <Trash2 size={14} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Suggestions */}
      <section className="sage-card p-6 md:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#667867]">
              {t('nutr.vegetarianOnly')}
            </p>
            <h3 className="mt-1 font-display text-2xl text-[#35483B]">{t('nutr.suggestions')}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'breakfast', 'lunch', 'dinner', 'snack'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterType(f)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  filterType === f
                    ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                    : 'border-[#CFD6C7] bg-[#FAF8F1] text-[#5E6E61]'
                }`}
              >
                {f === 'all' ? t('common.all') : t(`nutr.${f}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {shownSuggestions.map((item) => (
            <div key={item.title} className="flex items-start justify-between gap-4 rounded-2xl border border-[#E3E7DC] bg-[#FAF8F1] p-4">
              <div className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E8EBDD] text-[#35483B]">
                  <Leaf size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#35483B]">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-[#5E6E61]">{item.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatusPill tone="beige">{t(`nutr.${item.mealType}`)}</StatusPill>
                    {item.tags.map((tag) => (
                      <StatusPill key={tag} tone="soft">{tag}</StatusPill>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void quickLogSuggestion(item)}
                className="shrink-0 rounded-lg bg-[#E8EBDD] px-3 py-1.5 text-xs font-semibold text-[#35483B] hover:bg-[#35483B] hover:text-[#FAF8F1]"
              >
                + Log
              </button>
            </div>
          ))}
        </div>
      </section>

      <EducationalNotice />
    </div>
  );
}
