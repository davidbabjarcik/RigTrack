import { Menu } from 'lucide-react'
import { isAdminRole } from '@/lib/roles'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { HolidayGreeting } from '@/components/feedback/HolidayGreeting'
import { OfflineBanner } from '@/components/feedback/OfflineBanner'
import { BinAutoPurge } from '@/features/bin/BinAutoPurge'
import { useCompany } from '@/features/companies/company-context'
import { CompanyLogo } from '@/features/companies/CompanyLogo'
import { Credits } from './Credits'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { TodoKeywordWatcher } from '@/features/tasks/TodoKeywordWatcher'
import { TopNotices } from './TopNotices'
import { ThemeToggle } from './ThemeToggle'
import { FIXED_PINNED, visibleNavItems, type NavItem } from '@/lib/navigation'
import { usePinnedNav } from '@/lib/usePinnedNav'
import { useScrollTopOnNavigate } from '@/lib/useScrollTopOnNavigate'
import { cn } from '@/lib/utils'
import { tx, useLang, useT } from '@/lib/i18n'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { LanguageSync } from './LanguageToggle'


/** Položka menu ostane zvýraznená aj na príbuzných adresách (napr. /racks pod Cases a racks). */
function useAlsoActive(also: string[] | undefined) {
  const { pathname } = useLocation()
  return !!also?.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

function SidebarLink({ item }: { item: Pick<NavItem, 'label' | 'to' | 'icon' | 'also'> }) {
  const also = useAlsoActive(item.also)
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive: exact }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          exact || also ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )
      }
    >
      <item.icon className="size-5" aria-hidden />
      {tx(item.label)}
    </NavLink>
  )
}

function TabLink({ item }: { item: Pick<NavItem, 'label' | 'to' | 'icon' | 'also'> }) {
  const also = useAlsoActive(item.also)
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive: exact }) =>
        cn(
          'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium',
          exact || also ? 'text-accent' : 'text-muted-foreground',
        )
      }
    >
      <item.icon className="size-5" aria-hidden />
      <span className="max-w-full truncate px-1">{tx(item.label)}</span>
    </NavLink>
  )
}

/** Pätička: nahlásenie chyby (pošle so sebou aktuálnu stránku). Zoznam hlásení je na stránke hlásenia. */
function ReportBugLink() {
  const location = useLocation()
  const t = useT()
  if (location.pathname.startsWith('/bugs')) return null
  return (
    <p className="px-4 pb-2 text-center text-xs print:hidden">
      <Link to={`/bugs/new?from=${encodeURIComponent(location.pathname + location.search)}`} className="text-muted-foreground hover:text-foreground hover:underline">
        {t('Niečo nefunguje? Nahlásiť chybu', 'Something not working? Report a bug')}
      </Link>
    </p>
  )
}

export function AppLayout() {
  const { pinned } = usePinnedNav()
  const { active } = useCompany()
  const lang = useLang()
  const t = useT()
  useScrollTopOnNavigate()
  const navItems = visibleNavItems(active, lang)
  const moreItem = { id: 'more', label: t('Viac', 'More'), to: '/more', icon: Menu }
  // Prehľad je v spodnej lište vždy prvý, za ním vybrané moduly.
  const pinnedItems = [
    ...navItems.filter((item) => item.id === FIXED_PINNED),
    ...navItems.filter((item) => pinned.includes(item.id)).sort((a, b) => pinned.indexOf(a.id) - pinned.indexOf(b.id)),
  ]

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-surface md:flex print:hidden">
        <div className="flex h-16 items-center gap-2 px-5">
          <Link to="/" className="flex flex-1 items-center gap-2 rounded-lg" title={t('Na prehľad', 'To overview')}>
            <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="size-8 rounded-lg" />
            <span className="text-lg font-semibold tracking-tight">{tx('RigTrack')}</span>
          </Link>
          <NotificationBell />
          <ThemeToggle className="-mr-2" />
        </div>
        {active && (
          <Link
            to="/company/select"
            title={t('Zmeniť firmu', 'Switch company')}
            className="mx-3 mb-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            <CompanyLogo companyId={active.companyId} className="h-8 max-w-16" />
            <span className="min-w-0 truncate">{active.companyName}</span>
          </Link>
        )}
        <nav aria-label={t('Hlavná navigácia', 'Main navigation')} className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
          {navItems.map((item) => (
            <SidebarLink key={item.id} item={item} />
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        {/* Na mobile nie je bočný panel, preto má vlastnú úzku hlavičku. */}
        <header className="flex h-12 items-center gap-2 border-b bg-surface px-4 md:hidden print:hidden">
          <Link to="/" className="flex flex-1 items-center gap-2" title={t('Na prehľad', 'To overview')}>
            <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="size-6 rounded-md" />
            <span className="font-semibold tracking-tight">{tx('RigTrack')}</span>
          </Link>
          <NotificationBell />
          <ThemeToggle className="-mr-2" />
        </header>
        <TopNotices />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-10 md:px-8">
          <Outlet />
        </main>
        <ReportBugLink />
        <TodoKeywordWatcher />
        {/* Na mobile leží pod pätičkou spodná navigácia, preto väčší spodný okraj. */}
        <Credits className="px-4 pb-24 md:pb-6" />
      </div>

      <nav
        aria-label={t('Hlavná navigácia', 'Main navigation')}
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        {pinnedItems.map((item) => (
          <TabLink key={item.id} item={item} />
        ))}
        <TabLink item={moreItem} />
      </nav>

      {isAdminRole(active?.role) && <BinAutoPurge companyId={active.companyId} />}
      {isSupabaseConfigured && <LanguageSync />}
      <HolidayGreeting />
    </div>
  )
}
