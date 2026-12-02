import { describe, expect, it } from 'vitest'
import { sumarMeses, ventanaDeCargaAdmin } from './fecha'

describe('sumarMeses', () => {
  it('lleva al mismo día del mes que viene, cruzando el año', () => {
    expect(sumarMeses('2026-12-02', 1)).toBe('2027-01-02')
  })

  it('cae en el último día cuando el mes siguiente es más corto', () => {
    expect(sumarMeses('2027-01-31', 1)).toBe('2027-02-28')
    expect(sumarMeses('2028-01-31', 1)).toBe('2028-02-29')
    expect(sumarMeses('2026-10-31', 1)).toBe('2026-11-30')
  })
})

describe('ventanaDeCargaAdmin', () => {
  it('va de 7 días atrás hasta el mismo día del mes que viene', () => {
    expect(ventanaDeCargaAdmin('2026-12-02', 7)).toEqual({
      desde: '2026-11-25',
      hasta: '2027-01-02',
    })
  })

  it('no se mueve si la celda tocada cae dentro del mes, borde incluido', () => {
    expect(ventanaDeCargaAdmin('2026-12-02', 7, '2027-01-02')).toEqual({
      desde: '2026-11-25',
      hasta: '2027-01-02',
    })
  })

  it('se corre a un mes alrededor de una celda más lejana, para que la incluya', () => {
    const v = ventanaDeCargaAdmin('2026-12-02', 7, '2027-01-10')
    expect(v).toEqual({ desde: '2026-12-26', hasta: '2027-01-25' })
    expect('2027-01-10' >= v.desde && '2027-01-10' <= v.hasta).toBe(true)
  })

  it('nunca pide más días de los que acepta la ruta de Ariel (45)', () => {
    const dias = (d: string, h: string) =>
      Math.round((new Date(h).getTime() - new Date(d).getTime()) / 86_400_000) + 1
    for (const hoy of ['2026-01-31', '2026-03-31', '2026-12-02', '2027-07-31']) {
      const { desde, hasta } = ventanaDeCargaAdmin(hoy, 7)
      expect(dias(desde, hasta)).toBeLessThanOrEqual(45)
    }
  })
})
