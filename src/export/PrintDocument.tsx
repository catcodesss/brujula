import { formatExportDate, type ExportDocument } from './document'

// Documento exportable. Se usa igual en la vista previa y en la impresión (CSS print).
// Todo el texto va como texto React: nunca se inserta HTML de los datos.
export function PrintDocument({ doc, titleLevel = 1 }: { doc: ExportDocument; titleLevel?: 1 | 2 }) {
  const dateText = formatExportDate(doc.exportDate, doc.timeZone)
  const hasAreas = doc.areas.length > 0
  const Title = titleLevel === 1 ? 'h1' : 'h2'

  return (
    <article className="print-doc" aria-label="Documento de exportación">
      <header className="print-doc__header">
        <img className="print-doc__logo" src={`${import.meta.env.BASE_URL}assets/brujula/logo.svg`} alt="" width="28" height="28" />
        <div>
          <Title className="print-doc__title">{doc.title}</Title>
          {doc.alias && <p className="print-doc__alias">{doc.alias}</p>}
          <p className="print-doc__meta">
            Exportado el {dateText} (zona horaria {doc.timeZone})
          </p>
        </div>
      </header>

      <p className="print-doc__disclaimer">
        Herramienta complementaria de reflexión. No es una prueba psicológica ni sustituye atención
        profesional.
      </p>

      {hasAreas ? (
        doc.areas.map((area) => (
          <section key={area.id} className="print-doc__section">
            <h2 className="print-doc__h2">{area.label}</h2>
            {area.directions.length === 0 && (
              <p className="print-doc__text">No hay direcciones registradas en esta área.</p>
            )}
            {area.directions.map((direction) => (
              <div key={direction.id} className="print-doc__direction">
                <h3 className="print-doc__h3">{direction.label}</h3>
                {direction.fields.length > 0 && (
                  <dl className="print-doc__fields">
                    {direction.fields.map((field) => (
                      <div key={field.field} className="print-doc__field">
                        <dt>{field.label}</dt>
                        <dd>
                          {field.values.length === 1 ? (
                            <span className="print-doc__text">{field.values[0]}</span>
                          ) : (
                            <ul>
                              {field.values.map((value, index) => (
                                <li key={`${field.field}-${index}`}>{value}</li>
                              ))}
                            </ul>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {direction.originNotes && (
                  <p className="print-doc__text print-doc__notes">
                    <strong>Notas de procedencia:</strong> {direction.originNotes}
                  </p>
                )}
              </div>
            ))}
          </section>
        ))
      ) : (
        <p className="print-doc__text">No hay áreas seleccionadas.</p>
      )}

      {doc.summaryText && (
        <section className="print-doc__section">
          <h2 className="print-doc__h2">Resumen</h2>
          {doc.summaryText.split('\n\n').map((paragraph, index) => (
            <p key={index} className="print-doc__text">
              {paragraph}
            </p>
          ))}
        </section>
      )}

      {doc.editedText && (
        <section className="print-doc__section">
          <h2 className="print-doc__h2">Texto escrito por la persona (revisado)</h2>
          <p className="print-doc__text">{doc.editedText}</p>
        </section>
      )}

      {doc.clinicalNotes && (
        <section className="print-doc__section">
          <h2 className="print-doc__h2">Notas profesionales</h2>
          <p className="print-doc__text print-doc__source">
            Fuente: notas profesionales, no autorreporte de la persona.
          </p>
          {doc.clinicalNotes.length === 0 && (
            <p className="print-doc__text">No hay notas incluidas.</p>
          )}
          {doc.clinicalNotes.map((note) => (
            <div key={note.id} className="print-doc__note">
              <p className="print-doc__text">
                <strong>{note.kindLabel}</strong>
                {note.directionLabel ? ` · ${note.directionLabel}` : ''}
              </p>
              <p className="print-doc__text">{note.body}</p>
            </div>
          ))}
        </section>
      )}
    </article>
  )
}
