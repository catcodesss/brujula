import { useEffect } from 'react'
import { useSession } from '../app/useSession'
import type { Session } from '../domain/types'

/** Carga una sesión ficticia en el proveedor al montar. Solo para pruebas. */
export function SeedSession({ session }: { session: Session }) {
  const { importSession } = useSession()
  useEffect(() => {
    importSession(session)
  }, [importSession, session])
  return null
}
