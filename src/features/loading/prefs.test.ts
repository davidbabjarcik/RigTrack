import { describe, expect, it } from 'vitest'
import { legacyPrefs, readPrefs, spotLabel, withExcluded, withPlace, withVehicle } from './prefs'

const CASE = '00000000-0000-4000-8000-000000000001'
const ITEM = 'eq:00000000-0000-4000-8000-000000000002'
const VAN = '00000000-0000-4000-8000-0000000000a1'

describe('voľby nakladania', () => {
  it('z databázy prevezme len platné kľúče a hodnoty', () => {
    expect(
      readPrefs({
        places: { [CASE]: 'doors', [ITEM]: 'cab', zle: 'doors', [`${CASE}x`]: 'cab', '00000000-0000-4000-8000-000000000003': 'hore' },
        vehicles: { [CASE]: VAN, [ITEM]: 'nie-uuid', [`eq:${VAN}`]: 5 },
        excluded: [VAN, 'x', 3],
      }),
    ).toEqual({ places: { [CASE]: 'doors', [ITEM]: 'cab' }, vehicles: { [CASE]: VAN }, excluded: [VAN] })
    expect(readPrefs(null)).toEqual({ places: {}, vehicles: {}, excluded: [] })
    expect(readPrefs({ places: [1], vehicles: 'x', excluded: {} })).toEqual({ places: {}, vehicles: {}, excluded: [] })
  })

  it('mení miesto, vozidlo a vozidlá mimo plánu', () => {
    let prefs = withPlace(readPrefs(null), CASE, 'doors')
    prefs = withVehicle(prefs, CASE, VAN)
    prefs = withExcluded(prefs, VAN)
    expect(prefs).toEqual({ places: { [CASE]: 'doors' }, vehicles: { [CASE]: VAN }, excluded: [VAN] })
    prefs = withExcluded(withVehicle(withPlace(prefs, CASE, null), CASE, null), VAN)
    expect(prefs).toEqual({ places: {}, vehicles: {}, excluded: [] })
  })

  it('staršie „vykladá sa najskôr“ z prehliadača sa berie ako „pri dverách“', () => {
    localStorage.setItem('rigtrack.loading.first.e1', JSON.stringify([CASE, 'zle', 4]))
    expect(legacyPrefs('e1').places).toEqual({ [CASE]: 'doors' })
    localStorage.setItem('rigtrack.loading.first.e2', '{zle')
    expect(legacyPrefs('e2').places).toEqual({})
  })

  it('názov miesta', () => {
    expect(spotLabel('doors')).toBe('Pri dverách')
    expect(spotLabel(undefined)).toBeNull()
  })
})
