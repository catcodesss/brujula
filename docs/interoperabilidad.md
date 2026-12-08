# Interoperabilidad: contrato Brújula → Trayectoria (esquema 1)

Estado: **contrato documentado y probado en Brújula; Trayectoria todavía no existe como app
conectada.** No hay integración real ni red: Brújula descarga un archivo JSON y la persona lo lleva
a mano. No se promete que Trayectoria lo importe tal cual hasta que exista.

Implementación: `src/interop/trayectoria.ts` (construcción, validación, deduplicación) y
`src/export/TrayectoriaTransfer.tsx` (vista previa, selección y descarga).

## Forma del archivo

```json
{
  "schemaVersion": 1,
  "sourceApp": "brujula",
  "targetApp": "trayectoria",
  "exportId": "5b1c2d3e-4f50-4a61-8b72-9c83d4e5f601",
  "exportedAt": "2026-02-01T15:30:00.000Z",
  "sourceSessionId": "7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d",
  "directions": [
    {
      "sourceId": "1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b",
      "label": "Estudiar",
      "personalDefinition": "Dedicar tiempo a aprender algo nuevo (dato ficticio)",
      "areaLabel": "Aprendizaje"
    }
  ],
  "actions": [
    {
      "sourceId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
      "directionSourceId": "1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b",
      "behavior": "Leer 10 minutos (dato ficticio)",
      "context": "En la mañana"
    }
  ]
}
```

Ejemplo ficticio. Los identificadores son UUID v4 generados al exportar.

## Campos

| Campo | Obligatorio | Notas |
| --- | --- | --- |
| `schemaVersion` | sí | Debe ser `1`. Otro valor se rechaza. |
| `sourceApp` / `targetApp` | sí | `"brujula"` / `"trayectoria"`. |
| `exportId` | sí | UUID v4 de esta exportación. |
| `exportedAt` | sí | ISO 8601 UTC exacto (formato `toISOString`). |
| `sourceSessionId` | sí | UUID de la sesión de origen. |
| `directions[]` | sí (puede ser vacía) | `sourceId`, `label` obligatorios. `personalDefinition` y `areaLabel` opcionales. |
| `actions[]` | sí (puede ser vacía) | `sourceId`, `directionSourceId`, `behavior` obligatorios. `context`, `when`, `barriers`, `alternative` opcionales. |

Los campos opcionales **solo aparecen si la persona los eligió y tienen contenido**. Nunca se
rellenan con datos inventados.

## Qué nunca se incluye

- **Alias** de la sesión.
- **Notas profesionales** (`clinicalNotes`). El contrato no tiene campo para ellas.
- **Revisiones** (historial) y **resumen** generado o editado.
- Valoraciones (`ratings`) y biblioteca personal de tarjetas.

## Selección y transferencia parcial

- Se eligen direcciones concretas. Por defecto, todas.
- Solo entran las **acciones de las direcciones elegidas**. Las demás quedan fuera y la vista previa
  dice cuántas.
- La vista previa muestra el JSON exacto que se descargará. La descarga exige confirmar la revisión.

## Validación al recibir (`parseTrayectoriaExport`)

Se rechaza, sin importar nada, si:

- `schemaVersion` no es `1` (versión incompatible).
- `sourceApp` o `targetApp` no coinciden con Brújula → Trayectoria.
- Hay identificadores de exportación o de sesión que no son UUID.
- La fecha no es ISO UTC exacto.
- Hay direcciones o acciones con el mismo `sourceId` dentro del mismo archivo.
- Una acción apunta a una dirección que no está en el archivo (**referencia rota**).

## Deduplicación

- La clave de una copia es **`sourceApp` + `sourceId`** (por ejemplo `brujula:1f2e…`).
- Un contrato con una clave ya conocida **actualiza** el registro existente; nunca lo duplica
  (`mergeByKey`).
- Un `sourceId` de otra aplicación es otra clave: no colisiona.
- Re-exportar la misma dirección reutiliza su `sourceId`, así que es la misma copia lógica.

## Versiones

- Un cambio incompatible sube `schemaVersion`. Una versión que no se reconoce se rechaza con un
  mensaje claro y no se aplica nada a medias.
- Un cambio compatible (campo opcional nuevo) no cambia la versión: el lector debe ignorar campos
  que no conoce.

## Revocación local

- Borrar una sesión en Brújula **no borra** los archivos ya descargados ni las copias que Trayectoria
  haya importado. Solo afecta a lo que Brújula tiene guardado en este navegador.
- Para retirar datos de otra aplicación, hay que hacerlo allí.
- La interfaz lo dice antes de descargar.

## Pruebas

`src/interop/trayectoria.test.ts`: compatibilidad de versión, origen, referencias rotas, identificadores
repetidos, fechas, transferencias parciales, exclusión de alias y notas, ida y vuelta, y deduplicación.
