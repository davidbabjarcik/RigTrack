import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase/client'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ session: null, loading: isSupabaseConfigured })

  useEffect(() => {
    if (!supabase) return
    let userId: string | undefined
    let first = true
    // Prvá udalosť je INITIAL_SESSION, takže samostatné getSession() netreba.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextId = session?.user.id
      // Dáta predchádzajúceho používateľa nesmú prežiť odhlásenie ani zmenu účtu. Pri prvej udalosti žiadne
      // nie sú, a vymazanie by zrušilo dotazy verejnej stránky, ktorá sa práve načítava (napr. hodnotenie klienta
      // v prehliadači, kde je niekto prihlásený), a stránka by ostala na „Načítavam…“.
      if (!first && nextId !== userId) queryClient.clear()
      first = false
      userId = nextId
      setState({ session, loading: false })
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  return <AuthContext value={state}>{children}</AuthContext>
}
