import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import type { SessionListItem } from '../../storage/repository'

const STATUS_TEXT = { draft: 'En borrador', completed: 'Completada' } as const
const MODE_TEXT = { consultant: 'Consultante', professional: 'Profesional' } as const

type RepositoryLoader = ReturnType<typeof useSession>['getRepository']

interface LoadResult {
  items: SessionListItem[]
  error: string | null
}

async function loadItems(getRepository: RepositoryLoader): Promise<LoadResult> {
  const repo = await getRepository()
  if (!repo) return { items: [], error: null }
  try {
    return { items: await repo.list(), error: null }
  } catch (error) {
    return {
      items: [],
      error: error instanceof Error ? error.message : 'No se pudo leer el historial.',
    }
  }
}

// Historial: solo sesiones guardadas en este navegador, con consentimiento.
export function HistoryPage() {
  usePageTitle('Historial')
  const { consent, openSaved, duplicateSaved, deleteSaved, getRepository, storageError, session, hasSavedCopy } =
    useSession()
  const navigate = useNavigate()
  const [items, setItems] = useState<SessionListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<SessionListItem | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const result = await loadItems(getRepository)
    setItems(result.items)
    setLoadError(result.error)
  }, [getRepository])

  // La carga se resuelve en una promesa y solo entonces actualiza el estado (no dentro del efecto).
  useEffect(() => {
    let active = true
    void loadItems(getRepository).then((result) => {
      if (!active) return
      setItems(result.items)
      setLoadError(result.error)
    })
    return () => {
      active = false
    }
  }, [getRepository, session.revision, hasSavedCopy])

  async function open(id: string) {
    if (await openSaved(id)) navigate('/explorar')
  }

  async function duplicate(id: string) {
    const newId = await duplicateSaved(id)
    if (newId) {
      setMessage('Copia creada. Aparece como sesión nueva con procedencia de la original.')
      await reload()
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    const id = pendingDelete.id
    setPendingDelete(null)
    if (await deleteSaved(id)) {
      setMessage('Sesión borrada de este navegador.')
      await reload()
    }
  }

  if (consent !== 'save-on-device') {
    return (
      <section className="page container">
        <h1 className="page__title">Historial</h1>
        <EmptyState title="No hay sesiones guardadas">
          <p>
            El historial muestra solo sesiones que decidiste guardar en este navegador. Ahora estás
            usando la opción “Usar sin guardar”.
          </p>
          <p>
            <Link className="btn btn--secondary" to="/privacidad">
              Ver cómo funciona la privacidad
            </Link>
          </p>
        </EmptyState>
      </section>
    )
  }

  return (
    <section className="page container">
      <h1 className="page__title">Historial</h1>
      <p className="page__text">
        Sesiones guardadas en este navegador. Abrir una la carga para editarla. Duplicar crea una
        copia nueva con sus propios IDs. Borrar la elimina de este navegador de forma definitiva.
      </p>
      {message && <Alert tone="success">{message}</Alert>}
      {storageError && <Alert tone="error">{storageError}</Alert>}
      {loadError && <Alert tone="error">{loadError}</Alert>}

      {items && items.length === 0 && (
        <EmptyState title="Todavía no hay sesiones guardadas">
          <p>Puedes guardar desde Explorar con “Guardar en este dispositivo”.</p>
        </EmptyState>
      )}

      {items && items.length > 0 && (
        <ul className="history-list">
          {items.map((item) => (
            <li key={item.id} className="history-list__item">
              <h2 className="history-list__title">
                {item.alias || 'Sesión sin alias'}
              </h2>
              <p className="cards-list__hint">
                Actualizada: {new Date(item.updatedAt).toLocaleString('es')} ·{' '}
                {STATUS_TEXT[item.status]} · {MODE_TEXT[item.mode]} · revisión {item.revision}
              </p>
              <div className="group-row__actions">
                <Button onClick={() => open(item.id)}>Editar</Button>
                <Button variant="secondary" onClick={() => duplicate(item.id)}>
                  Duplicar
                </Button>
                <Button variant="secondary" onClick={() => setPendingDelete(item)}>
                  Borrar definitivamente
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={pendingDelete !== null}
        title="¿Borrar esta sesión?"
        onClose={() => setPendingDelete(null)}
      >
        <p>
          Se borrará esta sesión y todas sus revisiones de este navegador. No se puede deshacer.
          Las exportaciones que ya hayas descargado no se pueden eliminar desde aquí.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Conservar
          </Button>
          <Button onClick={confirmDelete}>Borrar definitivamente</Button>
        </div>
      </Dialog>
    </section>
  )
}
