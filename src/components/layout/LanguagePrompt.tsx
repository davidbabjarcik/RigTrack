import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { PUBLIC_PATH } from '@/lib/domTranslate'
import { chooseLang, getLang, hasStoredLang, LANGS, type Lang } from '@/lib/i18n'

/** Stránky na odkaz (/h/…, /o/… a pod.) otázka neprerušuje: klient rovno vidí obsah v jazyku svojho prehliadača. */
const onPublicPage = () => PUBLIC_PATH.test(window.location.pathname.slice(import.meta.env.BASE_URL.replace(/\/$/, '').length))

/**
 * Pri prvom otvorení sa appka neprihláseného opýta, či ju chce po slovensky alebo po anglicky (zvýraznený je jazyk
 * prehliadača). Prihlásený má jazyk v účte a mení ho v nastaveniach. Texty sú zámerne v oboch jazykoch naraz.
 */
export function LanguagePrompt() {
  const [open, setOpen] = useState(() => !hasStoredLang() && !onPublicPage())
  const { session, loading } = useAuth()
  if (!open || loading || session) return null
  const suggested = getLang()
  const pick = (lang: Lang) => {
    chooseLang(lang)
    setOpen(false)
  }
  return (
    <dialog
      ref={(node) => {
        if (!node || node.open) return
        node.showModal()
        node.querySelector<HTMLButtonElement>(`button[lang="${suggested}"]`)?.focus()
      }}
      data-no-translate
      aria-labelledby="language-title"
      className="m-auto w-[min(22rem,calc(100%-2rem))] rounded-2xl border bg-surface p-6 text-foreground shadow-2xl backdrop:bg-black/60 print:hidden"
      onClose={() => setOpen(false)}
    >
      <h2 id="language-title" className="text-lg font-semibold">Vyberte jazyk / Choose language</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {LANGS.map(({ value, label }) => (
          <Button key={value} lang={value} variant={value === suggested ? 'default' : 'outline'} onClick={() => pick(value)}>
            {label}
          </Button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Neskôr ho zmeníte prepínačom SK / EN alebo v nastaveniach.</p>
      <p className="mt-1 text-sm text-muted-foreground" lang="en">You can change it later with the SK / EN switch or in settings.</p>
    </dialog>
  )
}
