import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { CheckLevelsSettings } from '@/features/checks/CheckLevelsSettings'
import { LinksSettings } from '@/features/links/LinksSettings'
import { Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { InstallGuide } from '@/components/feedback/InstallGuide'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import {
  accountStatusKey,
  companyKeys,
  deleteInvitation,
  fetchAccountStatus,
  fetchInvitations,
  fetchMembers,
  inviteMember,
  removeMember,
  updateMemberRole,
  type AccountStatus,
} from '@/features/companies/api'
import { BackupSettings } from '@/features/backup/BackupSettings'
import { CaseTemplateSettings } from '@/features/cases/CaseTemplateSettings'
import { StageSettings } from '@/features/stage/StageSettings'
import { RulesSettings } from '@/features/events/RulesSettings'
import { PackagesSettings } from '@/features/packages/PackagesSettings'
import { useCompany, type Membership } from '@/features/companies/company-context'
import { BrandingSettings } from '@/features/companies/BrandingSettings'
import { ReviewLinksSettings } from '@/features/companies/ReviewLinksSettings'
import { CompanyProfileSettings } from '@/features/companies/CompanyProfileSettings'
import { DeleteCompanySettings } from '@/features/companies/DeleteCompanySettings'
import { DemoSettings } from '@/features/companies/DemoSettings'
import { MyDevicesSettings } from '@/features/devices/MyDevicesSettings'
import { AttendanceSettings } from '@/features/attendance/MyAttendance'
import { PushSettings } from '@/features/push/PushSettings'
import { CheckUpdateButton } from '@/components/feedback/CheckUpdateButton'
import { CompanyIssuersSettings } from '@/features/offers/CompanyIssuersSettings'
import { RentalDiscountSettings } from '@/features/rental/RentalDiscountSettings'
import { ResponsibilitiesSettings } from '@/features/responsibilities/ResponsibilitiesSettings'
import { DutySettings } from '@/features/duties/DutySettings'
import { EmailPrefs } from '@/features/news/EmailPrefs'
import { MfaSettings } from '@/features/auth/MfaSettings'
import { LookupSettings } from '@/features/equipment/LookupSettings'
import { useEquipmentLookups } from '@/features/equipment/useEquipmentLookups'
import { PermissionsSettings } from '@/features/permissions/PermissionsSettings'
import { can } from '@/lib/permissions'
import { isAdminRole, ROLE_LABELS, ROLES, type Role } from '@/lib/roles'
import { PriorityColorsSettings } from '@/features/tasks/PriorityColorsSettings'
import { CableColorsSettings } from '@/features/equipment/CableColorsSettings'
import { KindColorsSettings } from '@/features/equipment/KindColorsSettings'
import { KindOrderSettings } from '@/features/equipment/KindOrderSettings'
import { PrintSettings } from '@/features/print/PrintSettings'
import { MaintenanceSettings } from '@/features/maintenance/MaintenanceSettings'
import { WarehouseSettings } from '@/features/warehouse/WarehouseSettings'
import { MyDataSettings } from './MyDataSettings'
import { getSupabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { APP_VERSION } from '@/lib/version'
import { formatDateTime } from '@/lib/format'
import { tx, tf } from '@/lib/i18n'

/** Sekcia Nastavení – dá sa zbaliť; prehliadač si pamätá, čo máte zbalené. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <CollapsibleSection id={`settings.${title}`} title={title} className="mb-8">
      {children}
    </CollapsibleSection>
  )
}

/** Stav účtu člena alebo pozvaného: kto už má účet, potvrdil e-mail a kedy sa naposledy prihlásil. */
function useAccountStatus(company: Membership) {
  const status = useQuery({
    queryKey: accountStatusKey(company.companyId),
    queryFn: () => fetchAccountStatus(company.companyId),
    enabled: isAdminRole(company.role),
    retry: false,
  })
  return (email: string) => status.data?.find((item) => item.email === email.toLowerCase())
}

function AccountBadge({ status, invitation }: { status: AccountStatus | undefined; invitation?: boolean }) {
  if (!status) return null
  const [tone, text] = !status.hasAccount
    ? ['bg-muted text-muted-foreground', tx('ešte nemá účet')]
    : !status.confirmed
      ? ['bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200', tx('účet bez potvrdeného e-mailu')]
      : invitation
        ? ['bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200', tx('má účet, pozvánku ešte neprijal')]
        : status.lastSignInAt
          ? ['bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200', tf('naposledy {0}', formatDateTime(status.lastSignInAt))]
          : ['bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200', tx('má účet')]
  return <span className={cn('inline-block rounded-full px-2 py-0.5 text-xs font-medium', tone)}>{text}</span>
}

function RoleOptions() {
  return ROLES.map((role) => (
    <option key={role} value={role}>
      {tx(ROLE_LABELS[role])}
    </option>
  ))
}

function PermissionsSection({ companyId }: { companyId: string }) {
  const members = useQuery({ queryKey: companyKeys.members(companyId), queryFn: () => fetchMembers(companyId) })
  return <PermissionsSettings companyId={companyId} members={members.data ?? []} />
}

function Members({ company, userId }: { company: Membership; userId: string }) {
  const queryClient = useQueryClient()
  const isAdmin = isAdminRole(company.role)
  const key = companyKeys.members(company.companyId)
  const members = useQuery({ queryKey: key, queryFn: () => fetchMembers(company.companyId) })
  const statusOf = useAccountStatus(company)

  // Zmena vlastnej roly alebo odchod mení aj zoznam mojich firiem.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: key }),
      queryClient.invalidateQueries({ queryKey: companyKeys.memberships(userId) }),
    ])

  const changeRole = useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: Role }) =>
      updateMemberRole(company.companyId, memberId, role),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (memberId: string) => removeMember(company.companyId, memberId),
    onSettled: refresh,
  })

  if (members.isPending) return <p className="text-sm text-muted-foreground">{tx('Načítavam…')}</p>
  if (members.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">{tx('Členov sa nepodarilo načítať.')}</p>
    )
  }

  return (
    <>
      <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
        {members.data.map((member) => (
          <li key={member.userId} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {member.fullName || member.email}
                {member.userId === userId && <span className="text-muted-foreground">{' '}{tx('(vy)')}</span>}
              </p>
              {member.fullName && <p className="truncate text-sm text-muted-foreground">{member.email}</p>}
              <AccountBadge status={statusOf(member.email)} />
            </div>
            {isAdmin ? (
              <>
                <SelectField
                  label={tf('Rola: {0}', member.email)}
                  hideLabel
                  className="w-40"
                  value={member.role}
                  disabled={changeRole.isPending}
                  onChange={(e) => changeRole.mutate({ memberId: member.userId, role: e.target.value as Role })}
                >
                  <RoleOptions />
                </SelectField>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={tf('Odobrať: {0}', member.email)}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(tf('Odobrať {0} z firmy?', member.email))) remove.mutate(member.userId)
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">{tx(ROLE_LABELS[member.role])}</span>
            )}
          </li>
        ))}
      </ul>
      {(changeRole.isError || remove.isError) && (
        <p role="alert" className="mt-2 text-sm text-destructive">{tx('Zmena sa nepodarila. Firma musí mať vždy aspoň jedného admina.')}</p>
      )}
    </>
  )
}

function Invitations({ company }: { company: Membership }) {
  const queryClient = useQueryClient()
  const key = companyKeys.invitations(company.companyId)
  const invitations = useQuery({ queryKey: key, queryFn: () => fetchInvitations(company.companyId) })
  const statusOf = useAccountStatus(company)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('viewer')

  const invite = useMutation({
    mutationFn: () => inviteMember(company.companyId, email, role),
    onSuccess: () => {
      setEmail('')
      return queryClient.invalidateQueries({ queryKey: key })
    },
  })
  const cancel = useMutation({
    mutationFn: deleteInvitation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    invite.mutate()
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="mb-3 flex flex-col gap-3 rounded-xl border bg-surface p-4 sm:flex-row sm:items-end">
        <Field
          label={tx('E-mail')}
          type="email"
          required
          className="flex-1"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <SelectField label={tx('Rola')} className="sm:w-44" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <RoleOptions />
        </SelectField>
        <Button type="submit" disabled={invite.isPending}>{tx('Pozvať')}</Button>
      </form>
      {invite.isError && (
        <p role="alert" className="mb-3 text-sm text-destructive">{tx('Pozvánku sa nepodarilo vytvoriť. Možno už pre tento e-mail existuje.')}</p>
      )}
      <p className="mb-3 text-sm text-muted-foreground">{tx('Pozvánka sa neposiela e-mailom. Pozvaný ju uvidí po prihlásení do RigTracku účtom s touto adresou. Pri každej pozvánke vidíte, či si človek už účet vytvoril.')}</p>
      {invitations.data && invitations.data.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {invitations.data.map((invitation) => (
            <li key={invitation.id} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{invitation.email}</span>
                <AccountBadge status={statusOf(invitation.email)} invitation />
              </span>
              <span className="text-sm text-muted-foreground">{tx(ROLE_LABELS[invitation.role])}</span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={tf('Zrušiť pozvánku: {0}', invitation.email)}
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(invitation.id)}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function InventoryLookups({ companyId }: { companyId: string }) {
  const { categories, locations } = useEquipmentLookups(companyId)
  return (
    <>
      <Section title={tx('Kategórie techniky a ich farby')}>
        <p className="mb-2 text-sm text-muted-foreground">{tx('Farba kategórie je farebný pruh pri technike v zozname. Vyberte ju pri kategórii vpravo (Automaticky = podľa názvu). Technika bez kategórie má farbu podľa druhu – nižšie v „Farby druhov techniky“.')}</p>
        <LookupSettings companyId={companyId} table="equipment_categories" items={categories} noun={tx('kategóriu')} />
        <p className="mt-2 text-sm text-muted-foreground">{tx('Tovar v kategórii označenej ako spotrebný materiál (viazačky, konektory…) sa pri objednávke nepridáva do techniky, eviduje sa len jeho nákup a cena.')}</p>
      </Section>
      <Section title={tx('Farby druhov techniky')}>
        <KindColorsSettings companyId={companyId} canEdit />
      </Section>
      <Section title={tx('Umiestnenia')}>
        <LookupSettings companyId={companyId} table="locations" items={locations} noun={tx('umiestnenie')} />
      </Section>
      <Section title={tx('Šablóny cases')}>
        <CaseTemplateSettings companyId={companyId} />
      </Section>
      <Section title={tx('Tlač a kľúčové slová (@todo 31121800, @toprint 01001800)')}>
        <PrintSettings companyId={companyId} />
      </Section>
      <Section title={tx('Farby dĺžok káblov')}>
        <CableColorsSettings companyId={companyId} />
      </Section>
    </>
  )
}

export function SettingsPage() {
  const { session } = useAuth()
  const { active } = useCompany()
  const user = session!.user
  const company = active!

  const isAdmin = isAdminRole(company.role)
  const tabs = [
    { id: 'company', label: tx('Firma'), shown: true },
    { id: 'members', label: tx('Členovia'), shown: true },
    { id: 'permissions', label: tx('Oprávnenia'), shown: isAdmin },
    { id: 'lists', label: tx('Zoznamy'), shown: can(company, 'lookups.manage') },
    { id: 'stage', label: tx('Nivtec'), shown: can(company, 'lookups.manage') },
    { id: 'packages', label: tx('Balíky'), shown: can(company, 'lookups.manage') },
    // Pripomienky, úrovne kontroly a limity hodín / revízie sú spolu.
    { id: 'reminders', label: tx('Pripomienky a limity'), shown: can(company, 'lookups.manage') || can(company, 'maintenance.manage') },
    { id: 'warehouse', label: tx('Sklad'), shown: can(company, 'warehouse.manage') },
    { id: 'account', label: tx('Účet'), shown: true },
  ].filter((tab) => tab.shown)
  // Záložka je v adrese, aby sa na ňu dalo odkázať a aby ju prežilo obnovenie stránky.
  const [params, setParams] = useSearchParams()
  // Stará záložka „Limity a revízie“ je teraz v Pripomienkach.
  const wanted = params.get('tab') === 'maintenance' ? 'reminders' : params.get('tab')
  const tab = tabs.find((item) => item.id === wanted)?.id ?? 'company'

  return (
    <>
      <PageHeader title={tx('Nastavenia')} description={tx('Firma, členovia a účet')} />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={tx('Časti nastavení')}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setParams(item.id === 'company' ? {} : { tab: item.id }, { replace: true })}
            className={cn(
              'h-9 shrink-0 rounded-lg border px-3 text-sm font-medium',
              tab === item.id ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-muted',
            )}
          >
            {tx(item.label)}
          </button>
        ))}
      </div>

      {tab === 'company' && (
        <>
          <Section title={tx('Firma')}>
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-surface p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{company.companyName}</p>
                <p className="text-sm text-muted-foreground">{tx('Vaša rola:')}{' '}{tx(ROLE_LABELS[company.role])}</p>
              </div>
              <Link to="/company/select" className="shrink-0 text-sm font-medium text-accent hover:underline">{tx('Zmeniť firmu')}</Link>
            </div>
          </Section>

          <Section title={tx('Údaje o firme a sklad')}>
            <CompanyProfileSettings companyId={company.companyId} canEdit={isAdmin} />
          </Section>

          {isAdmin && (
            <Section title={tx('Vystavovanie ponúk – s.r.o. / živnosť')}>
              <CompanyIssuersSettings companyId={company.companyId} />
            </Section>
          )}
          {can(company, 'lookups.manage') && (
            <Section title={tx('Zľavy za dlhší prenájom')}>
              <RentalDiscountSettings companyId={company.companyId} />
            </Section>
          )}

          {isAdmin && (
            <Section title={tx('Logo a štítky na cases')}>
              <BrandingSettings companyId={company.companyId} />
            </Section>
          )}

          {isAdmin && (
            <Section title={tx('Hodnotenie od klientov – odkazy na recenzie')}>
              <ReviewLinksSettings companyId={company.companyId} />
            </Section>
          )}

          {isAdmin && (
            <Section title={tx('Prepojené firmy')}>
              <LinksSettings companyId={company.companyId} />
            </Section>
          )}


          {isAdmin && (
            <Section title={tx('Import a export')}>
              <BackupSettings companyId={company.companyId} companyName={company.companyName} />
            </Section>
          )}

          {isAdmin && (
            <Section title={tx('Kôš')}>
              <Link to="/admin/recycle-bin" className="flex items-center justify-between gap-3 rounded-xl border bg-surface p-4 hover:bg-muted">
                <span>
                  <span className="block font-medium">{tx('Zmazané záznamy')}</span>
                  <span className="block text-sm text-muted-foreground">{tx('Technika, cases, fotky a dokumenty sa dajú 30 dní obnoviť')}</span>
                </span>
                <span className="shrink-0 text-sm font-medium text-accent">{tx('Otvoriť')}</span>
              </Link>
            </Section>
          )}

          {can(company, 'audit.view') && (
            <Section title={tx('História zmien')}>
              <Link to="/audit" className="flex items-center justify-between gap-3 rounded-xl border bg-surface p-4 hover:bg-muted">
                <span>
                  <span className="block font-medium">{tx('Kto, kedy a čo zmenil')}</span>
                  <span className="block text-sm text-muted-foreground">{tx('Technika, cases, výpožičky, objednávky, vozidlá, servis a eventy')}</span>
                </span>
                <span className="shrink-0 text-sm font-medium text-accent">{tx('Otvoriť')}</span>
              </Link>
            </Section>
          )}

          {isAdmin && (
            <Section title={tx('Nebezpečná zóna')}>
              <DeleteCompanySettings userId={user.id} />
            </Section>
          )}
        </>
      )}

      {tab === 'members' && (
        <>
          <Section title={tx('Členovia')}>
            <Members company={company} userId={user.id} />
          </Section>
          {isAdmin && (
            <Section title={tx('Pozvánky')}>
              <Invitations company={company} />
            </Section>
          )}
        </>
      )}

      {tab === 'permissions' && (
        <Section title={tx('Oprávnenia')}>
          <PermissionsSection companyId={company.companyId} />
        </Section>
      )}
      {tab === 'permissions' && (
        <Section title={tx('Zodpovedné osoby')}>
          <ResponsibilitiesSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'lists' && <InventoryLookups companyId={company.companyId} />}

      {tab === 'packages' && (
        <Section title={tx('Balíky techniky')}>
          <PackagesSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'reminders' && can(company, 'lookups.manage') && (
        <Section title={tx('Pripomienky pri eventoch')}>
          <RulesSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'reminders' && isAdmin && (
        <Section title={tx('Činnosti pred, počas a po evente (nakladanie, kontrola hliníka…)')}>
          <DutySettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'reminders' && isAdmin && (
        <Section title={tx('Úrovne kontroly (cases, prevádzkové hodiny)')}>
          <CheckLevelsSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'reminders' && can(company, 'maintenance.manage') && (
        <Section title={tx('Limity hodín a revízie')}>
          <MaintenanceSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'warehouse' && (
        <Section title={tx('Sklad – rozmery, regály, police a palety')}>
          <WarehouseSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'stage' && (
        <Section title={tx('Pódium Nivtec')}>
          <StageSettings companyId={company.companyId} />
        </Section>
      )}

      {tab === 'account' && (
        <>
          <Section title={tx('Jazyk / Language')}>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-surface p-4">
              <LanguageToggle />
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">{tx('Slovenčina alebo angličtina – uloží sa k účtu. Hárky na tlač a štítky sú vždy po slovensky.')}</p>
            </div>
          </Section>
          <Section title={tx('Účet')}>
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-surface p-4">
              <p className="min-w-0 truncate">{user.email}</p>
              <Button variant="outline" size="sm" onClick={() => void getSupabase().auth.signOut()}>{tx('Odhlásiť sa')}</Button>
            </div>
          </Section>
          <Section title={tx('Moje údaje (GDPR)')}>
            <MyDataSettings email={user.email ?? ''} />
          </Section>
          <Section title={tx('Farby priorít úloh')}>
            <PriorityColorsSettings />
          </Section>
          <Section title={tx('Poradie techniky (moje zameranie)')}>
            <KindOrderSettings />
          </Section>
          <Section title={tx('Dvojfaktorové prihlásenie (2FA)')}>
            <MfaSettings recommended={isAdminRole(company.role)} />
          </Section>
          <Section title={tx('Upozornenia na mobil')}>
            <PushSettings userId={user.id} />
          </Section>
          <Section title={tx('Dochádzka')}>
            <AttendanceSettings companyId={company.companyId} />
          </Section>
          <Section title={tf('Moje zariadenia ({0})', company.companyName)}>
            <MyDevicesSettings companyId={company.companyId} userId={user.id} />
          </Section>
          <Section title={tx('E-mailové upozornenia')}>
            <EmailPrefs companyId={company.companyId} isAdmin={isAdminRole(company.role)} />
          </Section>
          <Section title={tx('Aplikácia na ploche')}>
            <InstallGuide />
          </Section>
          <Section title={tx('Demo')}>
            <DemoSettings userId={user.id} />
          </Section>
          <Section title={tx('O aplikácii')}>
            <div className="flex flex-col gap-3 rounded-xl border bg-surface p-4 text-sm">
              <p>{tx('RigTrack')}{' '}<strong>{tx('verzia')}{' '}{APP_VERSION}</strong>
              </p>
              <CheckUpdateButton />
              <Link to="/help" className="text-accent hover:underline">{tx('Návod a tipy – ako na veci, ktoré nie sú hneď vidieť')}</Link>
            </div>
          </Section>
        </>
      )}
    </>
  )
}
