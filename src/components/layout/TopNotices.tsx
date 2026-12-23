import { profileComplete, usePersonalProfile } from '@/features/profile/api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, ChevronRight, FileChartColumn, Gift, ShieldCheck, Smartphone, UserRoundPen, Megaphone, PackageCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { useCompany } from '@/features/companies/company-context'
import { exemptionKeys, fetchExemptions, missingDeviceKinds, useDevices } from '@/features/devices/api'
import { DEVICE_KIND_LABELS } from '@/features/devices/model'
import { addDeviceToCompanies, myDeviceKeys, useMyDevices } from '@/features/profile/devices'
import { markNewsRead, newsKeys, useNews } from '@/features/news/api'
import { NotificationsStrip } from '@/features/notifications/NotificationsStrip'
import { describeCelebration, upcomingCelebrations } from '@/features/staff/celebrations'
import { useStaff } from '@/features/staff/useStaff'
import { formatDateTime, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { yearReportYear } from '@/features/report/model'
import { APP_VERSION } from '@/lib/version'
import { tx, tf } from '@/lib/i18n'
import { listTotpFactors, mfaKeys } from '@/features/auth/mfa'
import { fetchMyIncomplete, incompleteKey } from '@/features/equipment/incomplete'
import { isAdminRole } from '@/lib/roles'

/** Na mobile je z upozornenia len nadpis (vysvetlenie je v cieli), aby pod ním ostalo miesto na obsah. */
const SLIM = 'rounded-xl border px-3 py-2 md:p-3 text-sm'
const More = () => <ChevronRight className="size-4 shrink-0 text-muted-foreground md:hidden" aria-hidden />

/** Novinky vo firme (nový event, priradenie do posádky) s tlačidlom „prečítané“. */
function NewsBell({ companyId, userId }: { companyId: string; userId: string }) {
  const queryClient = useQueryClient()
  const news = useNews(companyId, userId)
  const [open, setOpen] = useState(false)
  const read = useMutation({
    mutationFn: () => markNewsRead(companyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: newsKeys.read(companyId) }),
  })
  if (!news.ready || news.unread.length === 0) return null
  return (
    <div className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-sm dark:border-sky-900 dark:bg-sky-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <Bell className="size-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
        <button type="button" className="flex-1 text-left font-medium" aria-expanded={open} onClick={() => setOpen(!open)}>
          {news.unread.length === 1 ? tx('1 novinka') : news.unread.length < 5 ? tf('{0} novinky', news.unread.length) : tf('{0} noviniek', news.unread.length)}{' '}{tx('vo firme')}<span className="font-normal text-muted-foreground"> – {open ? tx('skryť') : tx('ukázať')}</span>
        </button>
        <Button variant="outline" size="sm" disabled={read.isPending} onClick={() => read.mutate()}>
          <CheckCheck className="size-4" aria-hidden />{tx('Prečítané')}</Button>
      </div>
      {open && (
        <ul className="mt-2 flex flex-col gap-1">
          {news.unread.map((item) => (
            <li key={item.id}>
              <Link to={item.link || '/'} className="flex flex-wrap justify-between gap-x-3 rounded-lg px-2 py-1 hover:bg-sky-100 dark:hover:bg-sky-900/40">
                <span className="font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground">{[item.actorName, formatDateTime(item.createdAt)].filter(Boolean).join(' · ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const SEEN_VERSION_KEY = 'rigtrack.seenVersion'

function readSeenVersion() {
  try {
    return localStorage.getItem(SEEN_VERSION_KEY)
  } catch {
    return APP_VERSION
  }
}

function saveSeenVersion() {
  try {
    localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION)
  } catch {
    // Bez úložiska sa oznam len znova ukáže po ďalšom načítaní.
  }
}

/**
 * Ročná správa sa hore ukáže len 31. 12. (za tento rok) a 1. 1. (za minulý); inak je v Štatistikách.
 * Dá sa zavrieť (zapamätá sa pre daný rok).
 */
function YearReportNotice() {
  const company = useCompany().active
  const year = yearReportYear(todayIso())
  const key = `rigtrack.yearReport.${year}`
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === '1'
    } catch {
      return false
    }
  })
  if (!year || hidden || !company || !can(company, 'report.view')) return null
  const close = () => {
    try {
      localStorage.setItem(key, '1')
    } catch {
      // Bez úložiska sa oznam len skryje do obnovenia stránky.
    }
    setHidden(true)
  }
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
      <FileChartColumn className="size-5 shrink-0 text-accent" aria-hidden />
      <span className="flex-1">
        <span className="font-medium">{tx('Ročná správa')}{' '}{year}{' '}{tx('je pripravená.')}</span>{' '}
        <Link to={`/report?year=${year}`} className="text-accent hover:underline" onClick={close}>{tx('Pozrieť')}</Link>
      </span>
      <button type="button" aria-label={tx('Zavrieť')} className="rounded p-1 text-muted-foreground hover:bg-accent/20" onClick={close}>
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
}

/** Po aktualizácii appky: „Nová verzia – pozrite, čo je nové“, kým ho človek nezavrie alebo neotvorí. */
function UpdateNotice() {
  const [seen, setSeen] = useState(readSeenVersion)
  // Prvé spustenie (nič uložené) nie je aktualizácia – len si verziu zapamätá.
  if (seen === null) {
    saveSeenVersion()
    return null
  }
  if (seen === APP_VERSION) return null
  const close = () => {
    saveSeenVersion()
    setSeen(APP_VERSION)
  }
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
      <Megaphone className="size-5 shrink-0 text-emerald-600" aria-hidden />
      <span className="flex-1">
        <span className="font-medium">{tx('RigTrack má novú verziu')}{' '}{APP_VERSION}.</span>{' '}
        <Link to="/changelog" className="text-accent hover:underline" onClick={close}>{tx('Pozrite, čo je nové')}</Link>
      </span>
      <button type="button" aria-label={tx('Zavrieť')} className="rounded p-1 text-muted-foreground hover:bg-emerald-100 dark:hover:bg-emerald-900/40" onClick={close}>
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
}

/**
 * Pás upozornení nad obsahom stránky: úvodný dotazník, chýbajúce zariadenia (červené),
 * narodeniny a meniny kolegov a novinky vo firme.
 */
export function TopNotices() {
  const company = useCompany().active
  const userId = useAuth().session?.user.id
  // Bez firmy a prihlásenia (napr. vývoj bez backendu) nie je čo ukazovať.
  if (!company || !userId) return null
  return (
    <>
      <Notices companyId={company.companyId} userId={userId} />
      {isAdminRole(company.role) && <MfaNotice />}
      {can(company, 'equipment.edit') && <IncompleteEquipmentNotice companyId={company.companyId} userId={userId} />}
    </>
  )
}

const INCOMPLETE_KEY = 'rigtrack:incomplete-hidden-until'

/**
 * Kto pridal techniku a chýbajú jej údaje (fotka, výrobca a model, kategória), tomu sa hore ukáže výzva, nech ich
 * doplní – s odkazmi na úpravu. „Neskôr“ ju skryje na 3 dni.
 */
function IncompleteEquipmentNotice({ companyId, userId }: { companyId: string; userId: string }) {
  const items = useQuery({ queryKey: incompleteKey(companyId, userId), queryFn: () => fetchMyIncomplete(companyId, userId), staleTime: 60_000 })
  const [hiddenUntil, setHiddenUntil] = useState(() => {
    try {
      return Number(localStorage.getItem(INCOMPLETE_KEY)) || 0
    } catch {
      return 0
    }
  })
  const [open, setOpen] = useState(false)
  // Čas sa číta raz pri vykreslení (výzva sa ukáže znova po obnovení stránky po troch dňoch).
  const [now] = useState(() => Date.now())
  if (!items.data || items.data.length === 0 || hiddenUntil > now) return null
  const list = items.data
  return (
    <div className="mx-auto flex w-full max-w-5xl px-4 pt-2 md:px-8 print:hidden">
      <div className="flex flex-1 flex-col gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
        <div className="flex items-start gap-3">
          <PackageCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          <button type="button" className="line-clamp-2 flex-1 text-left hover:underline md:line-clamp-none" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="font-medium">{list.length === 1 ? tx('Doplňte údaje k technike, ktorú ste pridali:') : tx('Doplňte údaje k technike, ktorú ste pridali')}</span>{' '}
            {list.length === 1 ? tf('{0} – chýba {1}', list[0].name, list[0].missing.map((word) => tx(word)).join(', ')) : `(${list.length}) – ${list.slice(0, 3).map((item) => item.name).join(', ')}${list.length > 3 ? '…' : ''}`}
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const until = Date.now() + 3 * 86_400_000
              setHiddenUntil(until)
              try {
                localStorage.setItem(INCOMPLETE_KEY, String(until))
              } catch {
                // Bez úložiska sa len nezapamätá.
              }
            }}
          >
            {tx('Neskôr')}
          </Button>
        </div>
        {(open || list.length === 1) && (
          <ul className="flex flex-col gap-1 pl-8">
            {list.map((item) => (
              <li key={item.id}>
                <Link to={`/equipment/${item.id}/edit`} className="text-accent hover:underline">
                  {item.name}
                </Link>{' '}
                <span className="text-muted-foreground">– {tx('chýba')} {item.missing.map((word) => tx(word)).join(', ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

const MFA_HINT_KEY = 'rigtrack:mfa-hint-hidden'

/** Admin / CEO bez 2FA: odporúčanie zapnúť ho (dá sa skryť). */
function MfaNotice() {
  const factors = useQuery({ queryKey: mfaKeys.factors, queryFn: listTotpFactors, retry: false, staleTime: 5 * 60_000 })
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(MFA_HINT_KEY) === '1'
    } catch {
      return false
    }
  })
  if (hidden || !factors.isSuccess || factors.data.some((factor) => factor.verified)) return null
  return (
    <div className="mx-auto flex w-full max-w-5xl px-4 pt-2 md:px-8 print:hidden">
      <div className={`flex flex-1 items-center gap-3 border-accent/40 bg-accent/10 ${SLIM}`}>
        <ShieldCheck className="size-5 shrink-0 text-accent" aria-hidden />
        <Link to="/settings?tab=account" className="flex-1 hover:underline">
          <span className="font-medium">{tx('Zapnite dvojfaktorové prihlásenie')}</span>
          <span className="max-md:hidden">{' '}{tx('– ako admin máte prístup k celej firme. Okrem hesla aj kód z mobilu (Nastavenia → Účet).')}</span>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="size-8 p-0"
          aria-label={tx('Skryť')}
          onClick={() => {
            setHidden(true)
            try {
              localStorage.setItem(MFA_HINT_KEY, '1')
            } catch {
              // Bez úložiska sa len nezapamätá.
            }
          }}
        >
          <X className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  )
}

function Notices({ companyId, userId }: { companyId: string; userId: string }) {
  const location = useLocation()
  const staff = useStaff(companyId)
  const devices = useDevices(companyId)
  const exemptions = useQuery({ queryKey: exemptionKeys.list(companyId), queryFn: () => fetchExemptions(companyId), retry: false })
  const [hiddenCelebrations, setHiddenCelebrations] = useState(false)

  const today = todayIso()
  const me = staff.people.find((person) => person.memberId === userId)
  const allMissing = devices.isSuccess && exemptions.isSuccess ? missingDeviceKinds(devices.data, exemptions.data, userId) : []
  // Zariadenia z profilu (zapísané v inej firme) sa dajú jedným klikom pridať aj sem – tie nie sú „chýbajúce“.
  const mine = useMyDevices(userId)
  const fromProfile = (mine.data ?? []).filter((device) => allMissing.includes(device.kind as (typeof allMissing)[number]) && !device.companyIds.includes(companyId))
  const missing = allMissing.filter((kind) => !fromProfile.some((device) => device.kind === kind))
  const queryClient = useQueryClient()
  const copyDevices = useMutation({
    mutationFn: () => addDeviceToCompanies([companyId], fromProfile[0]).then(async (failed) => {
      for (const device of fromProfile.slice(1)) failed.push(...(await addDeviceToCompanies([companyId], device)))
      return failed
    }),
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['company', companyId] }), queryClient.invalidateQueries({ queryKey: myDeviceKeys.all(userId) })]),
  })
  const celebrations = upcomingCelebrations(staff.people, today, 2)
  const onWelcome = location.pathname === '/welcome'
  const profile = usePersonalProfile(userId)
  const profileIncomplete = profile.isSuccess && !profileComplete(profile.data)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 pt-4 empty:hidden md:px-8 print:hidden">
      <UpdateNotice />
      <YearReportNotice />
      {profileIncomplete && (
        <Link to="/company/select?view=profile" className={`flex items-center gap-3 border-accent/40 bg-accent/10 hover:bg-accent/20 ${SLIM}`}>
          <UserRoundPen className="size-5 shrink-0 text-accent" aria-hidden />
          <span className="flex-1">
            <span className="font-medium">{tx('Doplňte svoj profil')}</span><span className="max-md:hidden">{' '}{tx('– meno, telefón a ďalšie údaje zadáte raz pre všetky firmy.')}</span></span>
          <More />
        </Link>
      )}
      {/* Kartu zamestnanca vyplní profil; výzva len keď profil (migrácia) nie je k dispozícii. */}
      {me && !me.onboarded && !onWelcome && profile.isError && (
        <Link to="/welcome" className={`flex items-center gap-3 border-accent/40 bg-accent/10 hover:bg-accent/20 ${SLIM}`}>
          <UserRoundPen className="size-5 shrink-0 text-accent" aria-hidden />
          <span className="flex-1">
            <span className="font-medium">{tx('Doplňte svoje údaje')}</span><span className="max-md:hidden">{' '}{tx('– telefón, e-mail, fotka a pozícia. Zapíšu sa do vašej karty zamestnanca.')}</span></span>
          <More />
        </Link>
      )}
      {fromProfile.length > 0 && !onWelcome && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
          <Smartphone className="size-5 shrink-0 text-accent" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="font-medium">{tx('Vaše zariadenia z profilu')}</span> ({fromProfile.map((device) => device.name || tx(DEVICE_KIND_LABELS[device.kind])).join(', ')}{tx(') v tejto firme ešte nie sú.')}</span>
          <Button size="sm" disabled={copyDevices.isPending} onClick={() => copyDevices.mutate()}>
            {copyDevices.isPending ? tx('Pridávam…') : tx('Pridať aj sem')}
          </Button>
        </div>
      )}
      {missing.length > 0 && !onWelcome && (
        <Link
          to="/settings?tab=account"
          role="alert"
          className={`flex items-center gap-3 border-destructive/50 bg-destructive/10 hover:bg-destructive/15 ${SLIM}`}
        >
          <Smartphone className="size-5 shrink-0 text-destructive" aria-hidden />
          <span className="flex-1">
            <span className="font-medium text-destructive">{tx('Chýbajú vaše zariadenia:')}</span> {missing.map((kind) => tx(DEVICE_KIND_LABELS[kind])).join(', ')}<span className="max-md:hidden">{tx('. Zapíšte ich s MAC adresou v Nastaveniach → Účet. Ak niektoré nemáte, výnimku vám dá admin.')}</span></span>
          <More />
        </Link>
      )}
      {celebrations.length > 0 && !hiddenCelebrations && (
        <div className="flex items-start gap-3 rounded-xl border border-pink-300 bg-pink-50 p-3 text-sm dark:border-pink-900 dark:bg-pink-950/40">
          <Gift className="mt-0.5 size-5 shrink-0 text-pink-600" aria-hidden />
          <ul className="flex-1">
            {celebrations.map((item) => (
              <li key={`${item.kind}-${item.person.key}-${item.date}`}>
                {item.person.memberId === userId && item.date === today ? (
                  <span className="font-medium">{tx('Všetko najlepšie')}{' '}{item.kind === 'birthday' ? tx('k narodeninám') : tx('k meninám')}! 🎉</span>
                ) : (
                  <>
                    {describeCelebration(item, today)} –{' '}
                    <Link to={`/staff/${item.person.key}`} className="text-accent hover:underline">{tx('zablahoželajte')}</Link>
                  </>
                )}
              </li>
            ))}
          </ul>
          <button type="button" aria-label={tx('Skryť')} className="rounded p-1 text-muted-foreground hover:bg-pink-100 dark:hover:bg-pink-900/40" onClick={() => setHiddenCelebrations(true)}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <NotificationsStrip />
      <NewsBell companyId={companyId} userId={userId} />
    </div>
  )
}
