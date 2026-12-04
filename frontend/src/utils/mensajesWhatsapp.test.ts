import { describe, expect, it } from 'vitest'
import {
  mensajeDeArielCancelando,
  mensajeDeArielConfirmando,
  mensajeDeArielReprogramando,
  mensajeDeTurno,
  mensajeDeTurnosConfirmados,
  whatsappDeArielConfirmando,
  type DatosDelTurno,
} from './mensajesWhatsapp'

const ANA: DatosDelTurno = {
  nombre: 'Ana',
  servicio: 'Corte clásico',
  fecha: '2026-09-08',
  hora: '10:00',
  link: 'https://turnero.test/turno/aaa',
}
const TOTO: DatosDelTurno = {
  nombre: 'Toto',
  servicio: 'Corte clásico',
  fecha: '2026-09-08',
  hora: '10:20',
  link: 'https://turnero.test/turno/bbb',
}
const LUCA: DatosDelTurno = {
  nombre: 'Luca',
  servicio: 'Barba',
  fecha: '2026-09-08',
  hora: '10:40',
  link: 'https://turnero.test/turno/ccc',
}

describe('mensajeDeTurnosConfirmados', () => {
  // ⚠️ El test que protege el caso normal: reservando un turno solo, Ariel tiene que
  // recibir exactamente el mensaje de siempre.
  it('con un turno solo devuelve el mensaje de siempre, carácter por carácter', () => {
    expect(mensajeDeTurnosConfirmados([ANA])).toBe(
      mensajeDeTurno('confirmado', ANA),
    )
  })

  it('con varios los nombra a todos, con su nombre adelante del servicio', () => {
    const msg = mensajeDeTurnosConfirmados([ANA, TOTO, LUCA])
    expect(msg).toContain('soy Ana, reservé 3 turnos:')
    expect(msg).toContain('Ana · Corte clásico')
    expect(msg).toContain('Toto · Corte clásico')
    expect(msg).toContain('Luca · Barba')
  })

  it('lleva el link de cada turno, etiquetado con su nombre', () => {
    const msg = mensajeDeTurnosConfirmados([ANA, TOTO, LUCA])
    expect(msg).toContain('Ana: https://turnero.test/turno/aaa')
    expect(msg).toContain('Toto: https://turnero.test/turno/bbb')
    expect(msg).toContain('Luca: https://turnero.test/turno/ccc')
  })

  // El 👇 sobrevive porque `whatsappCon` va por api.whatsapp.com y no por wa.me, que lo
  // convierte en el rombito del signo de pregunta.
  it('conserva la manito que señala los links', () => {
    expect(mensajeDeTurnosConfirmados([ANA, TOTO])).toContain('👇')
  })

  it('no deja dos renglones en blanco seguidos', () => {
    const msg = mensajeDeTurnosConfirmados([ANA, TOTO, LUCA])
    expect(msg).not.toContain('\n\n\n')
  })

  it('lleva los datos para pagar una sola vez, aunque sean tres turnos', () => {
    const msg = mensajeDeTurnosConfirmados([ANA, TOTO, LUCA])
    expect(msg.split('Si querés pagar el turno por adelantado')).toHaveLength(2)
  })
})

// HU-33 — Los datos para transferir viajan en el mensaje (16/9/2026). El destino real es el
// chat del cliente: ahí le queda guardado el alias para cuando quiera pagar.
describe('los datos para pagar', () => {
  it('van al final del mensaje de confirmación, después del link', () => {
    const msg = mensajeDeTurno('confirmado', ANA)
    expect(msg).toContain(
      'Si querés pagar el turno por adelantado, acá tenés el alias 👇',
    )
    expect(msg).toContain('Alias: arielenrique22mp')
    expect(msg).toContain('CVU: 0000003100093653313742')
    expect(msg).toContain('Titular: Ariel Juan Domingo Enrique')
    // Después del link, que es lo que el cliente necesita primero.
    expect(msg.indexOf('Alias:')).toBeGreaterThan(msg.indexOf(ANA.link))
  })

  it('cierra pidiendo el comprobante, en mayúscula y al final de todo', () => {
    const msg = mensajeDeTurno('confirmado', ANA)
    expect(msg.endsWith('POR FAVOR MANDAR COMPROBANTE')).toBe(true)
    expect(mensajeDeTurnosConfirmados([ANA, TOTO])).toContain(
      'Titular: Ariel Juan Domingo Enrique\nPOR FAVOR MANDAR COMPROBANTE',
    )
  })

  it('van separados por un renglón vacío de lo que ya decía el mensaje', () => {
    expect(mensajeDeTurno('confirmado', ANA)).toContain(
      `${ANA.link}\n\nSi querés pagar el turno por adelantado`,
    )
  })

  // Los dos casos en que ofrecer el alias sería ruido, o peor: un turno cancelado no se
  // paga, y el que reprograma ya lo tenía reservado (y ya recibió los datos al sacarlo).
  it('no van en el mensaje de cancelación ni en el de reprogramación', () => {
    for (const motivo of [
      'cancelado',
      'reprogramado',
      'pedirReprogramar',
    ] as const) {
      expect(mensajeDeTurno(motivo, ANA)).not.toContain('Alias:')
    }
  })

  it('no deja dos renglones en blanco seguidos', () => {
    expect(mensajeDeTurno('confirmado', ANA)).not.toContain('\n\n\n')
  })
})

describe('mensajeDeArielConfirmando', () => {
  it('habla Ariel: saluda al cliente por su nombre, no se presenta como él', () => {
    const msg = mensajeDeArielConfirmando([ANA])
    expect(msg.startsWith('Hola Ana, te confirmo tu turno:')).toBe(true)
    expect(msg).not.toContain('Hola Ariel')
    expect(msg).not.toContain('soy Ana')
  })

  it('lleva lo mismo que el mensaje del cliente: turno, link y datos para pagar', () => {
    const msg = mensajeDeArielConfirmando([ANA])
    const delCliente = mensajeDeTurno('confirmado', ANA)
    // Todo lo que viene después del saludo es idéntico al del cliente.
    expect(msg.split('\n').slice(1)).toEqual(delCliente.split('\n').slice(1))
    expect(msg).toContain('https://turnero.test/turno/aaa')
    expect(msg).toContain('POR FAVOR MANDAR COMPROBANTE')
  })

  it('con varios turnos los nombra a todos y lleva el link de cada uno', () => {
    const msg = mensajeDeArielConfirmando([ANA, TOTO, LUCA])
    expect(msg.startsWith('Hola Ana, te confirmo los 3 turnos:')).toBe(true)
    expect(msg).toContain('Luca · Barba')
    expect(msg).toContain('Toto: https://turnero.test/turno/bbb')
    expect(msg.match(/POR FAVOR MANDAR COMPROBANTE/g)).toHaveLength(1)
  })

  it('no deja dos renglones en blanco seguidos', () => {
    expect(mensajeDeArielConfirmando([ANA])).not.toContain('\n\n\n')
    expect(mensajeDeArielConfirmando([ANA, TOTO])).not.toContain('\n\n\n')
  })
})

describe('whatsappDeArielConfirmando', () => {
  it('abre el chat del número de la ficha, sin el + y con el mensaje codificado', () => {
    const url = whatsappDeArielConfirmando('+5493514593325', [ANA])
    expect(
      url.startsWith('https://api.whatsapp.com/send?phone=5493514593325&text='),
    ).toBe(true)
    const texto = decodeURIComponent(url.split('&text=')[1])
    expect(texto).toBe(mensajeDeArielConfirmando([ANA]))
  })
})

describe('mensajeDeArielCancelando', () => {
  const msg = mensajeDeArielCancelando(ANA, 'https://turnero.test')

  it('habla Ariel y dice qué turno se cayó', () => {
    expect(msg.startsWith(`Hola Ana, cancelamos tu turno:`)).toBe(true)
    expect(msg).toContain(ANA.servicio)
    expect(msg).toContain(ANA.hora)
  })

  it('lleva el link de la web para reservar otro, nunca el de gestión del turno', () => {
    expect(msg).toContain(
      'Si querés, podés sacar otro turno acá:\nhttps://turnero.test',
    )
    expect(msg).not.toContain(ANA.link)
  })

  it('no lleva el alias para pagar: no hay turno que pagar', () => {
    expect(msg).not.toMatch(/alias/i)
  })
})

describe('mensajeDeArielReprogramando', () => {
  const msg = mensajeDeArielReprogramando(ANA)

  it('habla Ariel y dice para cuándo quedó el turno', () => {
    expect(msg.split('\n').slice(0, 4)).toEqual([
      'Hola Ana, reprogramamos tu turno para:',
      '',
      'Corte clásico',
      expect.stringContaining('· 10:00'),
    ])
  })

  it('lleva el link de gestión del turno, que es el mismo de antes', () => {
    expect(msg).toContain(ANA.link)
  })

  it('no lleva el alias: ya se lo mandaron al confirmar', () => {
    expect(msg).not.toMatch(/alias/i)
  })
})
