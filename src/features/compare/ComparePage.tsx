import { useEffect, useState } from 'react'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { describeValue, MAP_MIN_RADIAL, radialPoint } from '../explore/mapModel'
import type { SessionListItem, SessionRepository } from '../../storage/repository'
import type { Session } from '../../domain/types'
import {
  buildComparison,
  comparisonBlocker,
  MAX_COMPARED_SESSIONS,
  MAX_OVERLAY_SERIES,
  overlaySeries,
  type ComparableSession,
  type ComparisonResult,
} from './compare'

const SIZE = 320
const CENTER = SIZE / 2
const RADIUS = 110
// Dos series: círculo y rombo, con trazo distinto para que no dependan solo del color.
const MARKERS = ['circle', 'diamond'] as const

function dateOf(iso: string | null): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

function OverlayMap({ axes, series }: { axes: string[]; series: Array<Array<number | null>> }) {
  const count = axes.length
  return (
    <svg className="radial-map" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" focusable="false">
      {[2, 4, 6, 8, 10].map((tick) => (
        <circle key={tick} cx={CENTER} cy={CENTER} r={(tick / 10) * RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.2" />
      ))}
      {series.map((values, s) =>
        values.map((value, index) => {
          if (value === null) return null
          const p = radialPoint(index, count, value / 10, RADIUS, CENTER)
          if (MARKERS[s] === 'circle') {
            return <circle key={`${s}-${index}`} cx={p.x} cy={p.y} r="6" fill={s === 0 ? 'var(--blue, #31594E)' : 'none'} stroke="currentColor" strokeWidth="2" />
          }
          return (
            <rect
              key={`${s}-${index}`}
              x={p.x - 6}
              y={p.y - 6}
              width="12"
              height="12"
              transform={`rotate(45 ${p.x} ${p.y})`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="3 2"
            />
          )
        }),
      )}
    </svg>
  )
}

// Comparación temporal (Fase 10). Solo sesiones guardadas que la persona elige explícitamente.
// Descriptiva: sin flechas, sin "mejora", sin causalidad, sin interpolar.
export function ComparePage() {
  usePageTitle('Comparar sesiones')
  const { getRepository, consent } = useSession()
  const [saved, setSaved] = useState<SessionListItem[] | null>(null)
  const [repo, setRepo] = useState<SessionRepository | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ComparisonResult | null>(null)
  const [loaded, setLoaded] = useState<ComparableSession[]>([])
  const [areaPick, setAreaPick] = useState<string[] | null>(null)
  const [seriesPick, setSeriesPick] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    getRepository().then(async (r) => {
      if (cancelled) return
      if (!r) {
        setSaved([])
        return
      }
      setRepo(r)
      try {
        const items = await r.list()
        if (!cancelled) setSaved(items)
      } catch {
        if (!cancelled) {
          setSaved([])
          setError('No se pudieron leer las sesiones guardadas.')
        }
      }
    })
    return () => {
      cancelled = true
    }
  }, [getRepository, consent])

  function toggle(id: string) {
    setPicked((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id].slice(0, MAX_COMPARED_SESSIONS),
    )
    setResult(null)
  }

  async function compare() {
    setError(null)
    if (!repo) return
    const sessions: Session[] = []
    for (const id of picked) {
      const found = await repo.get(id)
      if (found) sessions.push(found)
    }
    const items: ComparableSession[] = sessions.map((session) => ({
      session,
      alias: session.alias ?? '',
    }))
    const blocker = comparisonBlocker(items, confirmed)
    if (blocker) {
      setError(blocker)
      setResult(null)
      return
    }
    const built = buildComparison(items)
    setLoaded(items)
    setResult(built)
    setAreaPick(null)
    setSeriesPick(built.sessionIds.slice(0, MAX_OVERLAY_SERIES))
    if (built.areas.length === 0) {
      setError('Las sesiones elegidas no tienen áreas en común. No hay nada que comparar.')
    }
  }

  const sessionTitle = (id: string) => {
    const item = loaded.find((l) => l.session.id === id)
    return item?.alias || 'Sesión sin alias'
  }

  const chosenAreas = result
    ? result.areas.filter((a) => areaPick === null || areaPick.includes(a.key))
    : []
  const overlay = result && seriesPick.length > 0 ? overlaySeries(result, seriesPick) : null

  if (saved === null) return <section className="page container"><p>Cargando…</p></section>

  return (
    <section className="page container compare">
      <h1 className="page__title">Comparar sesiones</h1>
      <Alert tone="info">
        Compara sesiones guardadas en este navegador. Solo se comparan las áreas que aparecen en
        todas las sesiones elegidas. Las diferencias son descriptivas: no indican causa ni éxito.
      </Alert>

      {!repo || saved.length === 0 ? (
        <EmptyState title="No hay sesiones guardadas para comparar">
          <p>Guarda una sesión en este navegador desde Explorar para poder compararla. Sin consentimiento no se guarda nada.</p>
        </EmptyState>
      ) : (
        <>
          <fieldset className="export-fieldset">
            <legend>Elige de 2 a {MAX_COMPARED_SESSIONS} sesiones</legend>
            {saved.map((item) => (
              <div className="export-check" key={item.id}>
                <label className="export-check__label">
                  <input type="checkbox" checked={picked.includes(item.id)} onChange={() => toggle(item.id)} />
                  {item.alias || 'Sesión sin alias'} · última modificación {dateOf(item.updatedAt)}
                </label>
              </div>
            ))}
          </fieldset>

          <div className="export-check">
            <label className="export-check__label">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              Confirmo que todas las sesiones elegidas corresponden a la misma persona.
            </label>
          </div>

          {error && <Alert tone="warning">{error}</Alert>}
          <Button onClick={compare}>Comparar sesiones elegidas</Button>
        </>
      )}

      {result && result.areas.length > 0 && (
        <div className="compare__results">
          <fieldset className="export-fieldset">
            <legend>Áreas a mostrar</legend>
            {result.areas.map((area) => (
              <div className="export-check" key={area.key}>
                <label className="export-check__label">
                  <input
                    type="checkbox"
                    checked={areaPick === null || areaPick.includes(area.key)}
                    onChange={() => {
                      const current = areaPick ?? result.areas.map((a) => a.key)
                      setAreaPick(
                        current.includes(area.key)
                          ? current.filter((k) => k !== area.key)
                          : [...current, area.key],
                      )
                    }}
                  />
                  {area.label}
                </label>
              </div>
            ))}
          </fieldset>

          {result.sessionIds.length > MAX_OVERLAY_SERIES && (
            <fieldset className="export-fieldset">
              <legend>Series del mapa (máximo {MAX_OVERLAY_SERIES})</legend>
              {result.sessionIds.map((id) => (
                <div className="export-check" key={id}>
                  <label className="export-check__label">
                    <input
                      type="checkbox"
                      checked={seriesPick.includes(id)}
                      disabled={!seriesPick.includes(id) && seriesPick.length >= MAX_OVERLAY_SERIES}
                      onChange={() =>
                        setSeriesPick((current) =>
                          current.includes(id)
                            ? current.filter((x) => x !== id)
                            : [...current, id].slice(-MAX_OVERLAY_SERIES),
                        )
                      }
                    />
                    {sessionTitle(id)}
                  </label>
                </div>
              ))}
            </fieldset>
          )}

          {overlay && 'series' in overlay && chosenAreas.length >= MAP_MIN_RADIAL && chosenAreas.length <= 8 && (
            <figure className="compare__map">
              <OverlayMap
                axes={chosenAreas.map((a) => a.label)}
                series={overlay.series.map((s) =>
                  chosenAreas.map((a) => a.cells[result.sessionIds.indexOf(s.sessionId)].value),
                )}
              />
              <figcaption>
                Series: {overlay.series.map((s, i) => `${sessionTitle(s.sessionId)} (${i === 0 ? 'círculo' : 'rombo'})`).join(' · ')}.
                Un hueco significa "no registrado"; no se dibuja ni se estima.
              </figcaption>
            </figure>
          )}

          <table className="compare__table">
            <caption className="sr-only">Valoraciones por área y sesión, con fecha de registro</caption>
            <thead>
              <tr>
                <th scope="col">Área</th>
                {result.sessionIds.map((id) => (
                  <th scope="col" key={id}>
                    {sessionTitle(id)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chosenAreas.map((area) => (
                <tr key={area.key}>
                  <th scope="row">{area.label}</th>
                  {area.cells.map((cell, i) => (
                    <td key={result.sessionIds[i]}>
                      {describeValue(cell.value, cell.hasRating)}
                      {cell.recordedAt ? ` · ${dateOf(cell.recordedAt)}` : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          {result.notComparable.length > 0 && (
            <Alert tone="info">
              No comparables (no están en todas las sesiones):{' '}
              {result.notComparable.map((n) => `${n.label} (falta en ${n.missingIn.join(', ')})`).join('; ')}.
            </Alert>
          )}
        </div>
      )}
    </section>
  )
}
