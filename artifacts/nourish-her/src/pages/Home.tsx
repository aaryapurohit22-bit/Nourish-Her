import { Link } from 'wouter';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Dumbbell,
  Globe,
  Leaf,
  LineChart,
  MessageSquareHeart,
  Moon,
  ShieldCheck,
  Target,
  Utensils,
} from 'lucide-react';
import { BotanicalSprig, Logo } from '@/components/sage-ui';
import { useAuth } from '@/lib/auth';
import { LANGUAGE_LABELS, useI18n } from '@/lib/i18n';

export default function Home() {
  const { user, setLanguage } = useAuth();
  const { t, language } = useI18n();

  return (
    <div className="sage-grain botanical-grid min-h-[100dvh] bg-[#FAF8F1] text-[#35483B]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-10">
        <Logo to={user ? '/dashboard' : '/'} />
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#5E6E61] md:flex">
          <a href="#approach" className="hover:text-[#35483B]">{t('home.navApproach')}</a>
          <a href="#care" className="hover:text-[#35483B]">{t('home.navCare')}</a>
          <a href="#privacy" className="hover:text-[#35483B]">{t('home.navPrivacy')}</a>
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-xl border border-[#D9DFD1] bg-[#FFFFFF] p-0.5 sm:flex">
            <Globe size={14} className="ml-2 mr-1 text-[#5E6E61]" />
            {LANGUAGE_LABELS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => void setLanguage(item.code)}
                className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                  language === item.code
                    ? 'bg-[#E8EBDD] text-[#35483B]'
                    : 'text-[#5E6E61] hover:text-[#35483B]'
                }`}
              >
                {item.code.toUpperCase()}
              </button>
            ))}
          </div>
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#35483B] px-4 py-2.5 text-sm font-semibold text-[#FAF8F1] shadow-sm hover:bg-[#26352B]"
            >
              {t('nav.dashboard')} <ArrowRight size={15} className="ml-1 inline" />
            </Link>
          ) : (
            <>
              <Link
                href="/auth"
                className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-[#35483B] hover:bg-[#E8EBDD] sm:block"
              >
                {t('common.signIn')}
              </Link>
              <Link
                href="/auth?mode=signup"
                className="rounded-xl bg-[#35483B] px-4 py-2.5 text-sm font-semibold text-[#FAF8F1] shadow-sm hover:bg-[#26352B]"
              >
                {t('home.startSpace')} <ArrowRight size={15} className="ml-1 inline" />
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-10 md:grid-cols-[1.06fr_.94fr] md:items-center md:px-10 md:pb-28 md:pt-16">
        <div className="max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#CFD6C7] bg-[#E8EBDD] px-3.5 py-1.5 text-xs font-semibold text-[#35483B]">
            <Leaf size={13} />
            <span>{t('home.eyebrow')}</span>
          </div>
          <h1 className="font-display text-[48px] leading-[1.02] tracking-[-0.04em] text-[#35483B] md:text-[72px]">
            {t('home.heroTitle1')}{' '}
            <em className="italic text-[#6C7F69]">{t('home.heroTitleEm')}</em>{' '}
            {t('home.heroTitle2')}
          </h1>
          <p className="mt-6 max-w-md text-[16px] leading-7 text-[#5E6E61] md:text-[17px]">
            {t('home.heroSub')}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href={user ? '/dashboard' : '/auth?mode=signup'}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#35483B] px-6 py-3 text-sm font-semibold text-[#FAF8F1] shadow-sage-soft hover:-translate-y-0.5 hover:bg-[#26352B]"
            >
              {user ? t('nav.dashboard') : t('home.ctaCreate')} <ArrowRight size={16} />
            </Link>
            {!user && (
              <Link
                href="/auth"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CFD6C7] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#35483B] hover:border-[#35483B]"
              >
                {t('home.ctaSignIn')}
              </Link>
            )}
          </div>
          <div className="mt-10 flex items-center gap-3 border-t border-[#DFE4D8] pt-5 text-xs text-[#5E6E61]">
            <ShieldCheck size={17} className="shrink-0 text-[#35483B]" />
            <span>{t('home.privacyLine')}</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[28px] border border-[#D5DCCB] bg-[#E8EBDD] p-6 shadow-sage-soft md:p-8">
          <BotanicalSprig className="pointer-events-none absolute -right-4 -top-4 h-56 w-40 text-[#A7B3A0]/55" />
          <div className="relative z-10 rounded-[20px] border border-[#FAF8F1] bg-[#FAF8F1]/92 p-6 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#667867]">
              {t('home.cardKicker')}
            </p>
            <h2 className="mt-2 font-display text-2xl text-[#35483B]">
              {t('home.cardTitle')}
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#35483B] p-4 text-[#FAF8F1]">
                <CalendarDays size={18} className="text-[#E8EBDD]" />
                <p className="mt-4 text-sm font-semibold">{t('nav.cycle')}</p>
                <p className="mt-1 text-xs text-[#C8D3C4]">{t('common.estimateLabel')}</p>
              </div>
              <div className="rounded-2xl border border-[#D5C9B8] bg-[#F1EBE1] p-4 text-[#35483B]">
                <Moon size={18} className="text-[#35483B]" />
                <p className="mt-4 text-sm font-semibold">{t('nav.sleep')}</p>
                <p className="mt-1 text-xs text-[#5E6E61]">{t('sleep.trend')}</p>
              </div>
              <div className="rounded-2xl border border-[#D5DCCB] bg-[#E8EBDD] p-4 text-[#35483B]">
                <Bell size={18} className="text-[#35483B]" />
                <p className="mt-4 text-sm font-semibold">{t('nav.reminders')}</p>
                <p className="mt-1 text-xs text-[#5E6E61]">{t('rem.pushTitle')}</p>
              </div>
              <div className="rounded-2xl border border-[#DFE4D8] bg-[#FFFFFF] p-4 text-[#35483B]">
                <MessageSquareHeart size={18} className="text-[#35483B]" />
                <p className="mt-4 text-sm font-semibold">{t('nav.community')}</p>
                <p className="mt-1 text-xs text-[#5E6E61]">{t('com.cat.general')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="approach" className="border-y border-[#E1E5D9] bg-[#FFFFFF] px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-7xl grid gap-10 md:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#667867]">
              {t('home.approachKicker')}
            </p>
            <h2 className="mt-3 max-w-sm font-display text-4xl leading-tight tracking-[-0.03em] text-[#35483B]">
              {t('home.approachTitle')}
            </h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              { icon: Target, num: '01', title: 'Notice patterns', text: 'Track cycles, sleep, meals, movement, and symptoms in one calm record.' },
              { icon: BookOpen, num: '02', title: 'Understand more', text: 'Medically responsible, plain-language guidance across PCOS, menopause, and hygiene.' },
              { icon: Leaf, num: '03', title: 'Choose gently', text: 'Smart reminders and respectful community support that move at your pace.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num}>
                  <div className="mb-4 flex items-center justify-between border-b border-[#E1E5D9] pb-3 text-xs font-bold text-[#667867]">
                    <span>{item.num}</span>
                    <Icon size={18} className="text-[#35483B]" />
                  </div>
                  <h3 className="font-semibold text-[#35483B]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#5E6E61]">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="care" className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#667867]">
            {t('home.careKicker')}
          </p>
          <h2 className="mt-3 font-display text-4xl leading-tight tracking-[-0.03em] text-[#35483B] md:text-5xl">
            {t('home.careTitle')}
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-12">
          {[
            { href: '/cycle', title: t('nav.cycle'), span: 'md:col-span-7', bg: 'bg-[#E8EBDD] border-[#D5DCCB]', icon: CalendarDays },
            { href: '/nutrition', title: t('nav.nutrition'), span: 'md:col-span-5', bg: 'bg-[#F1EBE1] border-[#D5C9B8]', icon: Utensils },
            { href: '/sleep', title: t('nav.sleep'), span: 'md:col-span-4', bg: 'bg-[#A7B3A0]/30 border-[#A7B3A0]/45', icon: Moon },
            { href: '/fitness', title: t('nav.fitness'), span: 'md:col-span-4', bg: 'bg-[#FFFFFF] border-[#DFE4D8]', icon: Dumbbell },
            { href: '/progress', title: t('nav.progress'), span: 'md:col-span-4', bg: 'bg-[#E8EBDD] border-[#D5DCCB]', icon: LineChart },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={user ? tile.href : '/auth?mode=signup'}
                className={`group ${tile.span} ${tile.bg} flex min-h-[168px] flex-col justify-between rounded-2xl border p-6 hover:-translate-y-0.5 md:p-7`}
              >
                <Icon size={21} className="text-[#35483B]" />
                <div>
                  <h3 className="font-display text-2xl tracking-[-0.02em] text-[#35483B]">
                    {tile.title}
                  </h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5E6E61] group-hover:text-[#35483B]">
                    {t('common.explore')} <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <footer id="privacy" className="bg-[#35483B] px-5 py-16 text-[#FAF8F1] md:px-10 md:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#A7B3A0]">
                {t('home.footerKicker')}
              </p>
              <h2 className="mt-3 max-w-lg font-display text-4xl leading-tight tracking-[-0.03em]">
                {t('home.footerTitle')}
              </h2>
            </div>
            <Link
              href={user ? '/dashboard' : '/auth?mode=signup'}
              className="inline-flex min-h-[46px] w-fit items-center gap-2 rounded-xl bg-[#E8EBDD] px-5 py-2.5 text-sm font-semibold text-[#26352B] hover:bg-[#FAF8F1]"
            >
              {user ? t('nav.dashboard') : t('home.startSpace')} <ArrowRight size={15} />
            </Link>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-2 border-t border-[#4B6151] pt-6 text-xs text-[#C8D3C4]">
            <span>{t('home.footerNote1')}</span>
            <span>{t('home.footerNote2')}</span>
            <span>{t('home.footerNote3')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
