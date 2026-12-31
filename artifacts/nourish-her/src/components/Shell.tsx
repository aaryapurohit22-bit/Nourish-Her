import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Droplets,
  Dumbbell,
  Globe,
  Home as HomeIcon,
  LineChart,
  LogOut,
  Menu,
  MessageSquareHeart,
  Moon,
  Settings,
  ShieldCheck,
  SunMedium,
  Utensils,
  X,
} from 'lucide-react';
import { apiFetch } from '@workspace/api-client-react';
import { useAuth } from '@/lib/auth';
import { LANGUAGE_LABELS, useI18n } from '@/lib/i18n';
import type { AppNotification, Language } from '@/lib/types';
import { BotanicalSprig, Logo } from './sage-ui';

function getGreetingKey(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'greet.morning';
  if (hour >= 12 && hour < 17) return 'greet.afternoon';
  if (hour >= 17 && hour < 21) return 'greet.evening';
  return 'greet.night';
}

export function Shell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const { user, logout, setLanguage } = useAuth();
  const { t, language } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{
        success: boolean;
        notifications: AppNotification[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // silent background refresh failure
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => void loadNotifications(), 30_000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const markRead = async (id: string, isRead: boolean) => {
    await apiFetch(`/api/notifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    });
    await loadNotifications();
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    await loadNotifications();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleLang = async (lang: Language) => {
    setLangOpen(false);
    await setLanguage(lang);
  };

  const navGroups = [
    {
      label: t('nav.overview'),
      items: [
        { href: '/dashboard', label: t('nav.dashboard'), icon: HomeIcon },
        { href: '/progress', label: t('nav.progress'), icon: LineChart },
      ],
    },
    {
      label: t('nav.careLibrary'),
      items: [
        { href: '/cycle', label: t('nav.cycle'), icon: CalendarDays },
        { href: '/pcos', label: t('nav.pcos'), icon: Activity },
        { href: '/menopause', label: t('nav.menopause'), icon: SunMedium },
        { href: '/nutrition', label: t('nav.nutrition'), icon: Utensils },
        { href: '/hygiene', label: t('nav.hygiene'), icon: Droplets },
        { href: '/fitness', label: t('nav.fitness'), icon: Dumbbell },
        { href: '/sleep', label: t('nav.sleep'), icon: Moon },
      ],
    },
    {
      label: t('nav.connect'),
      items: [
        { href: '/reminders', label: t('nav.reminders'), icon: Bell },
        { href: '/community', label: t('nav.community'), icon: MessageSquareHeart },
      ],
    },
  ];

  const pageTitles: Record<string, string> = {
    '/progress': t('nav.progress'),
    '/cycle': t('nav.cycle'),
    '/pcos': t('nav.pcos'),
    '/menopause': t('nav.menopause'),
    '/nutrition': t('nav.nutrition'),
    '/hygiene': t('nav.hygiene'),
    '/fitness': t('nav.fitness'),
    '/sleep': t('nav.sleep'),
    '/reminders': t('nav.reminders'),
    '/community': t('nav.community'),
    '/settings': t('nav.settings'),
  };

  const dateLabel = new Intl.DateTimeFormat(
    language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-US',
    { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  ).format(new Date());

  const currentTitle =
    location === '/dashboard'
      ? `${t(getGreetingKey())}${user ? `, ${user.firstName}` : ''}`
      : pageTitles[location] || 'Nourish Her';

  const initials = user
    ? `${user.firstName[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'NH'
    : 'NH';

  return (
    <div className="sage-grain min-h-[100dvh] bg-[#FAF8F1] text-[#35483B]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col overflow-y-auto bg-[#35483B] px-5 py-6 text-[#FAF8F1] transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <BotanicalSprig className="pointer-events-none absolute -bottom-6 -right-4 h-52 w-36 text-[#A7B3A0]/15" />

        <div className="relative z-10 flex items-center justify-between">
          <Logo dark to="/dashboard" />
          <button
            type="button"
            className="rounded-lg p-2 text-[#C8D3C4] hover:bg-[#465C4D] lg:hidden"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className="relative z-10 mt-7 flex items-center gap-3 rounded-2xl border border-[#4E6454] bg-[#2D3E32] p-3 hover:border-[#A7B3A0]"
        >
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#D5C9B8] text-xs font-bold text-[#26352B]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#FAF8F1]">
              {user ? `${user.firstName} ${user.lastName}`.trim() : 'Account'}
            </p>
            <p className="truncate text-[11px] text-[#B8C6B4]">{user?.email}</p>
          </div>
        </Link>

        <nav className="relative z-10 mt-7 flex-1 space-y-6" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9BB09A]">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = location === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                        active
                          ? 'bg-[#E8EBDD] font-semibold text-[#26352B]'
                          : 'text-[#DCE3D8] hover:bg-[#425748] hover:text-[#FAF8F1]'
                      }`}
                    >
                      <Icon size={17} strokeWidth={active ? 2.2 : 1.75} />
                      <span className="truncate">{item.label}</span>
                      {item.href === '/reminders' && unreadCount > 0 && !active && (
                        <span className="ml-auto rounded-full bg-[#D5C9B8] px-2 py-0.5 text-[10px] font-bold text-[#26352B]">
                          {unreadCount}
                        </span>
                      )}
                      {active && <ChevronRight size={14} className="ml-auto shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative z-10 mt-6 border-t border-[#4B6151] pt-4">
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#DCE3D8] hover:bg-[#425748]"
          >
            <Settings size={17} /> {t('nav.settings')}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#DCE3D8] hover:bg-[#425748]"
          >
            <LogOut size={17} /> {t('common.logout')}
          </button>
          <div className="mt-4 rounded-xl bg-[#2B3B30] p-3.5">
            <div className="mb-1.5 flex items-center gap-2 text-[#C8D4C2]">
              <ShieldCheck size={14} />
              <span className="text-[11px] font-semibold">{t('common.privateBadge')}</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#A8B7A6]">
              {t('common.privateDesc')}
            </p>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#26352B]/40 backdrop-blur-[2px] lg:hidden"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 border-b border-[#E1E5D9] bg-[#FAF8F1]/90 px-4 py-3.5 backdrop-blur-lg md:px-8">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="rounded-xl border border-[#D9DFD1] bg-[#FFFFFF] p-2 text-[#35483B] lg:hidden"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={19} />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667867]">
                  {dateLabel}
                </p>
                <h1 className="truncate text-lg font-semibold tracking-[-0.02em] text-[#35483B]">
                  {currentTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
              {/* Language Switcher */}
              <div className="relative" ref={langRef}>
                <button
                  type="button"
                  onClick={() => {
                    setLangOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  aria-label={t('common.language')}
                  aria-expanded={langOpen}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D9DFD1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#35483B] hover:border-[#A7B3A0]"
                >
                  <Globe size={15} />
                  <span className="hidden sm:inline">
                    {LANGUAGE_LABELS.find((l) => l.code === language)?.native}
                  </span>
                </button>
                {langOpen && (
                  <div className="absolute right-0 mt-2 w-40 rounded-2xl border border-[#D9DFD1] bg-[#FFFFFF] p-1.5 shadow-sage-soft">
                    {LANGUAGE_LABELS.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => void handleLang(item.code)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm ${
                          language === item.code
                            ? 'bg-[#E8EBDD] font-semibold text-[#35483B]'
                            : 'text-[#5E6E61] hover:bg-[#FAF8F1]'
                        }`}
                      >
                        <span>{item.native}</span>
                        {language === item.code && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setLangOpen(false);
                    if (!notifOpen) void loadNotifications();
                  }}
                  aria-label={t('nav.reminders')}
                  aria-expanded={notifOpen}
                  className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#D9DFD1] bg-[#FFFFFF] text-[#35483B] hover:border-[#A7B3A0]"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-[#35483B] px-1 text-[10px] font-bold text-[#FAF8F1]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[min(92vw,360px)] rounded-2xl border border-[#D9DFD1] bg-[#FFFFFF] shadow-sage-soft">
                    <div className="flex items-center justify-between border-b border-[#E8EBDD] px-4 py-3">
                      <p className="text-sm font-semibold text-[#35483B]">{t('rem.history')}</p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllRead()}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5E6E61] hover:text-[#35483B]"
                        >
                          <CheckCheck size={13} /> {t('rem.markAllRead')}
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F3EC]">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-[#5E6E61]">
                          {t('rem.noNotifications')}
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 ${n.isRead ? 'bg-[#FFFFFF]' : 'bg-[#F5F7F0]'}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#35483B]">{n.title}</p>
                              <button
                                type="button"
                                onClick={() => void markRead(n.id, !n.isRead)}
                                className="shrink-0 text-[10px] font-semibold text-[#5E6E61] hover:text-[#35483B]"
                              >
                                {n.isRead ? t('rem.markUnread') : t('rem.markRead')}
                              </button>
                            </div>
                            {n.message && (
                              <p className="mt-1 text-xs leading-5 text-[#5E6E61]">{n.message}</p>
                            )}
                            <p className="mt-1 text-[10px] text-[#849284]">
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="border-t border-[#E8EBDD] px-4 py-2.5 text-center">
                      <Link
                        href="/reminders"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-[#35483B] hover:underline"
                      >
                        {t('dash.manageReminders')} →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/settings"
                aria-label={t('nav.settings')}
                className="grid h-10 w-10 place-items-center rounded-full bg-[#D5C9B8] text-xs font-bold text-[#26352B] hover:bg-[#C8B9A4]"
              >
                {initials}
              </Link>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1380px] px-4 pb-16 pt-7 md:px-8">{children}</div>
      </main>
    </div>
  );
}
