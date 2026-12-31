import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Droplets,
  Dumbbell,
  MessageSquareHeart,
  Moon,
  Plus,
  SunMedium,
  Utensils,
} from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  BotanicalSprig,
  EmptyState,
  ErrorBanner,
  SageButton,
  SectionTitle,
  StatCard,
  StatusPill,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import { formatMinutes, type ProgressSummary } from '@/lib/types';

export default function Dashboard() {
  const { t } = useI18n();
  const [data, setData] = useState<ProgressSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ success: boolean } & ProgressSummary>('/api/progress/summary?days=30')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : t('common.error'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const cycle = data?.cycleSummary;
  const stats = data?.stats;

  return (
    <div className="page-enter">
      <SectionTitle
        eyebrow={t('nav.overview')}
        title={t('dash.title')}
        description={t('dash.subtitle')}
        action={
          <Link href="/cycle">
            <SageButton>
              <Plus size={16} /> {t('dash.quickLog')}
            </SageButton>
          </Link>
        }
      />

      <ErrorBanner message={error} />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-[#E8EBDD]/70" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('dash.cycleDay')}
              value={cycle?.currentCycleDay ? `Day ${cycle.currentCycleDay}` : t('common.notSet')}
              detail={
                cycle?.estimatedPhase
                  ? `${t(`cycle.${cycle.estimatedPhase}`)} · ${t('common.estimateLabel')}`
                  : t('dash.noCycleYet')
              }
              tone="forest"
              icon={CalendarDays}
            />
            <StatCard
              label={t('dash.hydrationToday')}
              value={`${data?.todayHydration ?? 0} ${t('dash.glasses')}`}
              detail={
                stats?.avgHydration !== null && stats?.avgHydration !== undefined
                  ? `30d avg: ${stats.avgHydration} ${t('dash.glasses')}`
                  : t('common.noEntries')
              }
              tone="soft"
              icon={Droplets}
            />
            <StatCard
              label={t('dash.sleepAvg')}
              value={formatMinutes(stats?.avgSleepMinutes)}
              detail={
                stats?.avgSleepQuality
                  ? `${stats.sleepEntries} nights · ${stats.avgSleepQuality}/5`
                  : t('common.noEntries')
              }
              tone="beige"
              icon={Moon}
            />
            <StatCard
              label={t('dash.movement')}
              value={`${stats?.totalMovementMinutes ?? 0} ${t('dash.minutes')}`}
              detail={`${stats?.movementSessions ?? 0} sessions`}
              tone="white"
              icon={Dumbbell}
            />
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
            <section className="sage-card p-6 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#667867]">
                    {t('nav.cycle')}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl text-[#35483B]">
                    {cycle?.estimatedNextPeriodDate
                      ? `${t('dash.nextEst')}: ${cycle.estimatedNextPeriodDate}`
                      : t('dash.noCycleYet')}
                  </h3>
                  {cycle?.estimatedNextPeriodDate && (
                    <div className="mt-2">
                      <StatusPill tone="beige">{t('common.estimateLabel')}</StatusPill>
                    </div>
                  )}
                </div>
                <Link
                  href="/cycle"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#35483B] hover:underline"
                >
                  {t('dash.openCycle')} <ArrowRight size={13} />
                </Link>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#F4F5ED] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#667867]">
                    {t('cycle.avgCycle')}
                  </p>
                  <p className="mt-1.5 font-display text-2xl text-[#35483B]">
                    {cycle?.averageCycleLength ? `${cycle.averageCycleLength} ${t('cycle.days')}` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F5ED] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#667867]">
                    {t('cycle.avgPeriod')}
                  </p>
                  <p className="mt-1.5 font-display text-2xl text-[#35483B]">
                    {cycle?.averagePeriodDuration ? `${cycle.averagePeriodDuration} ${t('cycle.days')}` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F5ED] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#667867]">
                    {t('dash.mood')}
                  </p>
                  <p className="mt-1.5 font-display text-2xl text-[#35483B]">
                    {data?.latestMood || '—'}
                  </p>
                </div>
              </div>
            </section>

            <section className="relative overflow-hidden rounded-2xl border border-[#D5DCCB] bg-[#E8EBDD] p-6 md:p-7">
              <BotanicalSprig className="pointer-events-none absolute -bottom-6 -right-4 h-40 w-28 text-[#A7B3A0]/50" />
              <div className="relative z-10">
                <div className="flex items-start justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5E6E61]">
                    {t('app.name')}
                  </p>
                  <BookOpen size={19} className="text-[#35483B]" />
                </div>
                <h3 className="mt-2 font-display text-2xl text-[#35483B]">
                  {t('dash.careNoteTitle')}
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#5E6E61]">
                  {t('dash.careNoteBody')}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <StatusPill tone="soft">{stats?.mealCount ?? 0} {t('dash.mealsLogged')}</StatusPill>
                  <StatusPill tone="sage">{stats?.activeReminders ?? 0} {t('dash.activeReminders')}</StatusPill>
                </div>
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="sage-card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-2xl text-[#35483B]">
                  {t('dash.upcomingReminders')}
                </h3>
                <Link
                  href="/reminders"
                  className="text-xs font-bold text-[#35483B] hover:underline"
                >
                  {t('dash.manageReminders')} →
                </Link>
              </div>
              {data?.upcomingReminders && data.upcomingReminders.length > 0 ? (
                <div className="space-y-2.5">
                  {data.upcomingReminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E8EBDD] text-[#35483B]">
                          <Bell size={15} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#35483B]">
                            {rem.title}
                          </p>
                          <p className="text-xs text-[#5E6E61]">
                            {t(`rem.cat.${rem.category}`)} · {t(`rem.freq.${rem.frequency}`)}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-[#E8EBDD] px-2.5 py-1 text-xs font-bold text-[#35483B]">
                        {rem.scheduledTime}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Bell}
                  title={t('rem.noNotifications')}
                  action={
                    <Link href="/reminders">
                      <SageButton variant="quiet">{t('rem.create')}</SageButton>
                    </Link>
                  }
                />
              )}
            </section>

            <section className="sage-card p-6">
              <h3 className="mb-4 font-display text-2xl text-[#35483B]">
                {t('dash.quickLinks')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {[
                  { href: '/pcos', label: t('nav.pcos'), icon: Activity },
                  { href: '/menopause', label: t('nav.menopause'), icon: SunMedium },
                  { href: '/nutrition', label: t('nav.nutrition'), icon: Utensils },
                  { href: '/hygiene', label: t('nav.hygiene'), icon: Droplets },
                  { href: '/sleep', label: t('nav.sleep'), icon: Moon },
                  { href: '/community', label: t('nav.community'), icon: MessageSquareHeart },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-3 rounded-xl border border-[#E3E7DC] bg-[#FAF8F1] p-3.5 hover:border-[#A7B3A0] hover:bg-[#E8EBDD]/50"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E8EBDD] text-[#35483B]">
                        <Icon size={17} />
                      </span>
                      <span className="truncate text-sm font-semibold text-[#35483B]">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
