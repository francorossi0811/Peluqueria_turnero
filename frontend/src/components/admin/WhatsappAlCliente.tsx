import { fechaLegible } from '../../utils/fecha'
import {
  whatsappDeArielCancelando,
  whatsappDeArielConfirmando,
  whatsappDeArielReprogramando,
} from '../../utils/mensajesWhatsapp'
import { Modal } from '../ui/Modal'
import type { TurnoAdmin } from '../../types/api'

/** HU-36 — El link al chat del cliente con la confirmación ya escrita, o `null` si el turno
 * no tiene ficha.
 *
 * ⚠️ Mira la **ficha** (`turno.cliente`) y no `clienteTelefono`. Sin ficha no hay número en
 * el que confiar: o no se cargó teléfono, o el backend no lo pudo normalizar, y en los dos
 * casos el botón llevaría a un chat que no existe. La ficha es justamente la prueba de que
 * el número sirve (HU-25).
 *
 * El link de gestión se arma con el `origin` del panel, que es el mismo sitio que ve el
 * cliente: el panel vive en `/admin` del mismo frontend. Mismo cálculo que `ReservarPage`. */
export function linkDeWhatsappAlCliente(turnos: TurnoAdmin[]): string | null {
  const telefono = turnos[0]?.cliente?.telefono
  if (!telefono) return null
  return whatsappDeArielConfirmando(
    telefono,
    turnos.map((t) => ({
      nombre: t.clienteNombre,
      servicio: t.servicio.nombre,
      fecha: t.fecha,
      hora: t.hora,
      link: `${window.location.origin}/turno/${t.id}`,
    })),
  )
}

/** HU-36 — El botón verde "Mandarle el link por WhatsApp". No dibuja nada si el turno no
 * tiene ficha.
 *
 * Es un `<a target="_blank">` y no un `location.href`: acá el toque es del usuario (no hay
 * una mutación en el medio, como en `ReservarPage`), así que el navegador no lo bloquea, y
 * abrirlo aparte deja el panel donde estaba. En el celular abre la app de WhatsApp. */
export function BotonWhatsappAlCliente({
  turnos,
  className = '',
}: {
  turnos: TurnoAdmin[]
  className?: string
}) {
  const href = linkDeWhatsappAlCliente(turnos)
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`bg-whatsapp text-sobre-estado flex items-center justify-center gap-2 rounded-md px-4 py-3 text-center text-base font-semibold transition hover:brightness-110 ${className}`}
    >
      Mandarle el link por WhatsApp
    </a>
  )
}

/** HU-36 — Lo que muestran las ventanas de carga después de guardar, cuando el turno quedó
 * con ficha: el turno ya está en la agenda, y el siguiente paso natural es mandarle el link
 * al cliente que está enfrente o del otro lado del teléfono.
 *
 * Sin ficha no se muestra: la ventana se cierra sola como siempre, porque no hay nada más
 * para hacer. */
export function PasoTurnoCargado({
  turnos,
  onClose,
}: {
  turnos: TurnoAdmin[]
  onClose: () => void
}) {
  const [primero] = turnos
  return (
    <div className="flex flex-col gap-4">
      <div className="border-realizado bg-superficie-2 rounded-md border-2 px-3 py-2">
        <p className="font-semibold">
          ✓{' '}
          {turnos.length > 1
            ? `${turnos.length} turnos cargados`
            : 'Turno cargado'}
        </p>
        <p className="text-tinta-suave text-sm">
          {primero.clienteNombre} · {fechaLegible(primero.fecha)} ·{' '}
          {primero.hora}
        </p>
      </div>
      <p className="text-tinta-suave text-sm">
        Mandale el link para que pueda reprogramar o cancelar. Se abre su chat
        con el mensaje ya escrito.
      </p>
      <BotonWhatsappAlCliente turnos={turnos} />
      <button
        type="button"
        onClick={onClose}
        className="text-tinta-suave hover:text-tinta py-2 text-base font-semibold"
      >
        Listo
      </button>
    </div>
  )
}

/** HU-37 / HU-39 — La pregunta "¿Querés avisarle por WhatsApp?" que sale después de que
 * Ariel cancela o reprograma a mano un turno **con ficha** (pedido de Franco, 4/12/2026:
 * antes el cancelar mostraba un botón sin preguntar, y el reprogramar no ofrecía nada).
 *
 * "Sí" es un `<a target="_blank">` y no un `location.href`: el toque es directo, así que el
 * navegador no lo bloquea, y el panel queda donde estaba. Al tocarlo la ventana se cierra
 * igual que con "No": el aviso ya salió (o está escrito en el chat), no queda nada más. */
function PreguntaAvisarPorWhatsapp({
  titulo,
  colorBorde,
  turno,
  href,
  onClose,
}: {
  titulo: string
  colorBorde: string
  turno: TurnoAdmin
  href: string
  onClose: () => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <div
        className={`${colorBorde} bg-superficie-2 rounded-md border-2 px-3 py-2`}
      >
        <p className="font-semibold">{titulo}</p>
        <p className="text-tinta-suave text-sm">
          {turno.clienteNombre} · {fechaLegible(turno.fecha)} · {turno.hora}
        </p>
      </div>
      <p className="text-tinta font-semibold">¿Querés avisarle por WhatsApp?</p>
      <p className="text-tinta-suave -mt-3 text-sm">
        Se abre su chat con el mensaje ya escrito.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClose}
        className="bg-whatsapp text-sobre-estado flex items-center justify-center gap-2 rounded-md px-4 py-3 text-center text-base font-semibold transition hover:brightness-110"
      >
        Sí, avisar por WhatsApp
      </a>
      <button
        type="button"
        onClick={onClose}
        className="text-tinta-suave hover:text-tinta py-2 text-base font-semibold"
      >
        No
      </button>
    </div>
  )
}

/** HU-39 — El paso que muestra `ModalEditarTurno` después de mover un turno con ficha. El
 * `turno` ya viene con la fecha y hora **nuevas**; el link de gestión es el mismo de
 * siempre porque cuando reprograma Ariel el id no cambia.
 *
 * Sin ficha no se muestra (devuelve `null`): el que lo usa cierra la ventana como antes. */
export function PasoTurnoReprogramado({
  turno,
  onClose,
}: {
  turno: TurnoAdmin
  onClose: () => void
}) {
  const telefono = turno.cliente?.telefono
  if (!telefono) return null
  const href = whatsappDeArielReprogramando(telefono, {
    nombre: turno.clienteNombre,
    servicio: turno.servicio.nombre,
    fecha: turno.fecha,
    hora: turno.hora,
    link: `${window.location.origin}/turno/${turno.id}`,
  })
  return (
    <PreguntaAvisarPorWhatsapp
      titulo="↻ Turno reprogramado"
      colorBorde="border-realizado"
      turno={turno}
      href={href}
      onClose={onClose}
    />
  )
}

/** HU-37 — El cartel que sale después de que Ariel cancela a mano un turno **con ficha**:
 * "Notificar por WhatsApp" abre el chat del cliente con la cancelación ya escrita.
 *
 * Lo dibuja `AgendaPage` y no el que canceló, porque cancelar se hace desde dos lugares
 * (el detalle de la grilla y la fila de la vista Día) y en la vista Día la fila desaparece
 * apenas el turno queda cancelado: el cartel no tendría dónde vivir.
 *
 * Sin ficha no se abre (mismo criterio que `linkDeWhatsappAlCliente`): no hay número en
 * el que confiar. El link para reservar otro es el `origin` del panel, que es la web del
 * cliente. */
export function ModalTurnoCancelado({
  turno,
  onClose,
}: {
  turno: TurnoAdmin
  onClose: () => void
}) {
  const telefono = turno.cliente?.telefono
  if (!telefono) return null
  const href = whatsappDeArielCancelando(
    telefono,
    {
      nombre: turno.clienteNombre,
      servicio: turno.servicio.nombre,
      fecha: turno.fecha,
      hora: turno.hora,
    },
    window.location.origin,
  )
  return (
    <Modal titulo="Turno cancelado" onClose={onClose}>
      <PreguntaAvisarPorWhatsapp
        titulo="✕ Turno cancelado"
        colorBorde="border-vino"
        turno={turno}
        href={href}
        onClose={onClose}
      />
    </Modal>
  )
}
