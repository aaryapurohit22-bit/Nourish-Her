import { useEffect, useState } from 'react';
import { ClipboardList, Droplets, Dumbbell, LineChart, Moon } from 'lucide-react';
import {
  Area,
  AreaChart,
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
  EmptyState,
  ErrorBanner,
  SectionTitle,
  StatCard,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import { formatMinutes, type ProgressSummary } from '@/lib/types';

export default function Progress() {
  const { t } = useI18n();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<ProgressSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ success: boolean } & ProgressSummary>(`/api/progress/summary?days=${days}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : t('common.error'));
      });
    return () => {
      active = false;
    };
  }, [days, t]);

  const stats = data?.stats;
  const trends = (data?.dailyTrends || []).map((item) => ({
    ...item,
    shortDate: item.date.slice(5),
  }));

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('prog.eyebrow')}
        title={t('prog.title')}
        description={t('prog.desc')}
        action={
          <div className="flex rounded-xl bg-[#E8EBDD] p-1">
            {([7, 30, 90] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDays(r)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  days === r
                    ? 'bg-[#FFFFFF] text-[#35483B] shadow-sm'
                    : 'text-[#5E6E61]'
                }`}
              >
                {t(`prog.days${r}`)}
              </button>
            ))}
          </div>
        }
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('prog.checkInDays')}
          value={String(stats?.checkInDays ?? 0)}
          detail={`of ${days} days`}
          tone="forest"
          icon={ClipboardList}
        />
        <StatCard
          label={t('dash.sleepAvg')}
          value={formatMinutes(stats?.avgSleepMinutes)}
          detail={`${stats?.sleepEntries ?? 0} nights logged`}
          tone="soft"
          icon={Moon}
        />
        <StatCard
          label={t('fit.totalMinutes')}
          value={`${stats?.totalMovementMinutes ?? 0} ${t('dash.minutes')}`}
          detail={`${stats?.movementSessions ?? 0} sessions`}
          tone="beige"
          icon={Dumbbell}
        />
        <StatCard
          label="Avg hydration"
          value={stats?.avgHydration !== null && stats?.avgHydration !== undefined ? `${stats.avgHydration}` : '—'}
          detail={`${t('dash.glasses')} / day`}
          tone="white"
          icon={Droplets}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('sleep.trend')}</h3>
          {trends.some((x) => x.sleepHours !== null) ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EBDD" />
                  <XAxis dataKey="shortDate" tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#FAF8F1', border: '1px solid #CFD6C7', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="sleepHours" stroke="#35483B" fill="#A7B3A0" fillOpacity={0.35} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={LineChart} title={t('prog.emptyChart')} />
          )}
        </section>

        <section className="sage-card p-6 md:p-7">
          <h3 className="mb-4 font-display text-2xl text-[#35483B]">{t('fit.chart')} & {t('prog.hydrationTrend')}</h3>
          {trends.some((x) => x.movementMinutes > 0 || x.hydrationGlasses > 0) ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EBDD" />
                  <XAxis dataKey="shortDate" tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#5E6E61', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#FAF8F1', border: '1px solid #CFD6C7', borderRadius: 12 }} />
                  <Bar dataKey="movementMinutes" name="Minutes" fill="#35483B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="hydrationGlasses" name="Glasses" fill="#A7B3A0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={Dumbbell} title={t('prog.emptyChart')} />
          )}
        </section>
      </div>
    </div>
  );
}
