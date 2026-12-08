import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { ExportPanel } from '../../export/ExportPanel'
import { BackupImport } from '../../export/BackupImport'
import { SaveBar } from '../explore/SaveBar'
import type { SessionListItem } from '../../storage/repository'
import { DEMO_CASES } from './demoCases'
import { NotesPanel } from './NotesPanel'
import { ReportedPanel, RevisionsPanel } from './DetailPanels'
import { filterSessions, NO_FILTERS, toListItem, type SessionFilters } from './filters'

type View = 'sessions' | 'detail' | 'export'

const STATUS_TEXT = { draft: 'En borrador', completed: 'Completada' } as const

// Espacio profesional (Fase 9). Vista de trabajo, NO autenticación ni barrera de seguridad.
export function ProPage() {
  usePageTitle('Espacio profesional')
  const {
    session,
    consent,
    hasSavedCopy,
    hasUnsavedChanges,
    isDemo,
    storageError,
    getRepository,
    openSaved,
    deleteSaved,
    newSession,
    loadDemo,
  } = useSession()
  const navigate = useNavigate()
  const [view, setView] = useState<View>('sessions')
  const [saved, setSaved] = useState<SessionListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [filters, setFilters] = useState<SessionFilters>(NO_FILTERS)
  const [showDemo, setShowDemo] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<SessionListItem | null>(null)
  const [pendingNew, setPendingNew] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  // Recarga la lista al cambiar consentimiento, guardado o tras borrar (reloadTick).
  useEffect(() => {
    let cancelled = false
    getRepository().then(async (repo) => {
      if (cancelled) return
      if (!repo) {
        setSaved([])
        return
      }
      try {
        const items = await repo.list()
        if (cancelled) return
        setSaved(items)
        setLoadError(null)
      } catch (error) {
        if (cancelled) return
        setLoadError(error instanceof Error ? error.message : 'No se pudieron leer las sesiones.')
        setSaved([])
      }
    })
    return () => {
      cancelled = true
    }
  }, [getRepository, consent, hasSavedCopy, session.revision, reloadTick])

  function createProfessional() {
    newSession('professional')
    navigate('/explorar')
  }

  function askCreate() {
    if (hasUnsavedChanges) setPendingNew(true)
    else createProfessional()
  }

  async function openDetail(id: string) {
    if (await openSaved(id)) setView('detail')
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    const id = pendingDelete.id
    setPendingDelete(null)
    if (await deleteSaved(id)) {
      setMessage('Sesión y todas sus revisiones borradas de este navegador.')
      setReloadTick((t) => t + 1)
      if (id === session.id) setView('sessions')
    }
  }

  const visible = saved === null ? [] : filterSessions(saved, filters)
  const navItem = (target: View, label: string) => (
    <li>
      <button
        type="button"
        className="pro-nav__button"
        aria-current={view === target ? 'page' : undefined}
        onClick={() => setView(target)}
      >
        {label}
      </button>
    </li>
  )

  return (
    <section className="page container pro">
      <h1 className="page__title">Espacio profesional</h1>
      <Alert tone="warning">
        Espacio de trabajo local. <strong>No es una autenticación ni una barrera de seguridad:</strong>{' '}
        cualquier persona con acceso a este navegador puede ver estos datos.
      </Alert>

      {isDemo && (
        <div className="demo-banner" role="note">
          <strong>Ejemplo ficticio.</strong> Estos datos son inventados, están solo en memoria, no se guardan
          automáticamente y no aparecen en el historial.
        </div>
      )}

      <div className="pro-layout">
        <nav className="pro-nav" aria-label="Secciones del espacio profesional">
          <ul>
            {navItem('sessions', 'Exploraciones')}
            {navItem('detail', 'Detalle')}
            {navItem('export', 'Exportar')}
          </ul>
        </nav>

        <div className="pro-main">
          {message && <Alert tone="success">{message}</Alert>}
          {storageError && <Alert tone="error">{storageError}</Alert>}

          {view === 'sessions' && (
            <section aria-labelledby="pro-sessions-title">
              <h2 id="pro-sessions-title" className="step__subtitle">
                Exploraciones
              </h2>
              <div className="step__inline-actions">
                <Button onClick={askCreate}>Nueva exploración</Button>
                <Button variant="secondary" onClick={() => setShowDemo((v) => !v)} aria-expanded={showDemo}>
                  Ver ejemplo ficticio
                </Button>
              </div>

              {showDemo && (
                <section className="pro-demo" aria-label="Ejemplos ficticios">
                  <p className="field__hint">Ejemplos inventados, solo en memoria. No se guardan.</p>
                  <ul className="history-list">
                    {DEMO_CASES.map((demo) => {
                      const item = toListItem(demo.make())
                      return (
                        <li key={item.id} className="history-list__item">
                          <h3 className="history-list__title">{demo.label}</h3>
                          <p className="cards-list__hint">Ficticio · {STATUS_TEXT[item.status]}</p>
                          <Button
                            variant="secondary"
                            onClick={() => {
                              loadDemo(demo.make())
                              setView('detail')
                            }}
                          >
                            Abrir {demo.label}
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              {consent !== 'save-on-device' ? (
                <EmptyState title="No hay exploraciones guardadas">
                  <p>
                    La lista muestra solo sesiones que guardaste en este navegador. Ahora usas “Usar sin guardar”.
                    Puedes ver un ejemplo ficticio o explorar sin guardar.
                  </p>
                  <p>
                    <Link className="btn btn--secondary" to="/privacidad">
                      Ver cómo funciona la privacidad
                    </Link>
                  </p>
                </EmptyState>
              ) : (
                <>
                  {loadError && <Alert tone="error">{loadError}</Alert>}
                  <FilterForm filters={filters} onChange={setFilters} />

                  {saved === null && <p role="status">Cargando exploraciones…</p>}
                  {saved !== null && saved.length === 0 && !loadError && (
                    <EmptyState title="Todavía no hay exploraciones guardadas">
                      <p>Puedes crear una nueva exploración profesional o abrir un ejemplo ficticio.</p>
                    </EmptyState>
                  )}
                  {saved !== null && saved.length > 0 && visible.length === 0 && (
                    <EmptyState title="Ninguna exploración coincide con el filtro">
                      <p>Cambia o limpia los filtros para ver las demás.</p>
                    </EmptyState>
                  )}

                  {visible.length > 0 && (
                    <ul className="history-list" aria-label="Exploraciones guardadas">
                      {visible.map((item) => (
                        <li key={item.id} className="history-list__item">
                          <h3 className="history-list__title">{item.alias || 'Sin alias'}</h3>
                          <p className="cards-list__hint">
                            Actualizada: {new Date(item.updatedAt).toLocaleString('es')} · {STATUS_TEXT[item.status]} ·
                            revisión {item.revision}
                          </p>
                          <div className="group-row__actions">
                            <Button onClick={() => openDetail(item.id)}>Abrir detalle</Button>
                            <Button variant="secondary" onClick={() => setPendingDelete(item)}>
                              Borrar definitivamente
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>
          )}

          {view === 'detail' && (
            <section aria-labelledby="pro-detail-title">
              <h2 id="pro-detail-title" className="step__subtitle">
                Detalle: {session.alias || (isDemo ? 'Ejemplo ficticio' : 'Sesión sin alias')}
              </h2>
              <p className="field__hint">
                Los datos reportados y tus notas profesionales están en paneles separados.
              </p>
              <SaveBar />
              {session.areas.length === 0 && !hasSavedCopy && !isDemo ? (
                <EmptyState title="Esta exploración todavía no tiene datos">
                  <p>Abre una exploración guardada o crea una nueva.</p>
                </EmptyState>
              ) : (
                <div className="pro-detail">
                  <ReportedPanel />
                  <NotesPanel />
                </div>
              )}
              <RevisionsPanel />
              <div className="step__inline-actions">
                <Link className="btn btn--secondary" to="/explorar">
                  Continuar en Explorar
                </Link>
                {hasSavedCopy && !isDemo && (
                  <Button variant="secondary" onClick={() => setPendingDelete(toListItem(session))}>
                    Borrar esta sesión definitivamente
                  </Button>
                )}
              </div>
            </section>
          )}

          {view === 'export' && (
            <section aria-labelledby="pro-export-title">
              <h2 id="pro-export-title" className="step__subtitle">
                Exportar y respaldar
              </h2>
              <ExportPanel mode="professional" />
              <BackupImport />
            </section>
          )}
        </div>
      </div>

      <Dialog open={pendingDelete !== null} title="¿Borrar esta sesión?" onClose={() => setPendingDelete(null)}>
        <p>
          Se borrará «{pendingDelete?.alias || 'Sin alias'}» con todas sus revisiones de este navegador. No se
          puede deshacer. Las copias que ya hayas descargado no se pueden eliminar desde aquí.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Conservar
          </Button>
          <Button onClick={confirmDelete}>Borrar definitivamente</Button>
        </div>
      </Dialog>

      <Dialog open={pendingNew} title="¿Crear una exploración nueva?" onClose={() => setPendingNew(false)}>
        <p>Hay cambios sin guardar en la exploración actual. Si creas una nueva, se perderán.</p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingNew(false)}>
            Seguir aquí
          </Button>
          <Button
            onClick={() => {
              setPendingNew(false)
              createProfessional()
            }}
          >
            Crear sin guardar
          </Button>
        </div>
      </Dialog>
    </section>
  )
}

function FilterForm({ filters, onChange }: { filters: SessionFilters; onChange: (f: SessionFilters) => void }) {
  return (
    <form className="pro-filters" aria-label="Filtrar exploraciones" onSubmit={(e) => e.preventDefault()}>
      <Field id="filter-alias" label="Alias" hint="Opcional. Contiene el texto, sin distinguir mayúsculas.">
        {({ id, describedBy }) => (
          <input
            id={id}
            type="text"
            value={filters.alias}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...filters, alias: e.target.value })}
          />
        )}
      </Field>
      <Field id="filter-from" label="Desde" hint="Fecha de última actualización (UTC).">
        {({ id, describedBy }) => (
          <input
            id={id}
            type="date"
            value={filters.from}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...filters, from: e.target.value })}
          />
        )}
      </Field>
      <Field id="filter-to" label="Hasta">
        {({ id, describedBy }) => (
          <input
            id={id}
            type="date"
            value={filters.to}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...filters, to: e.target.value })}
          />
        )}
      </Field>
      <Field id="filter-status" label="Estado">
        {({ id, describedBy }) => (
          <select
            id={id}
            value={filters.status}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...filters, status: e.target.value as SessionFilters['status'] })}
          >
            <option value="all">Todos</option>
            <option value="draft">En borrador</option>
            <option value="completed">Completada</option>
          </select>
        )}
      </Field>
      <Button variant="secondary" onClick={() => onChange(NO_FILTERS)}>
        Limpiar filtros
      </Button>
    </form>
  )
}
