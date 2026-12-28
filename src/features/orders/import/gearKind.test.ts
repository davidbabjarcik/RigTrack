import { describe, expect, it } from 'vitest'
import { guessGearKind } from './gearKind'

// Vymyslené výrobky; dôležité sú všeobecné slová v popise.
const kind = (...descriptions: string[]) => [...new Set(descriptions.map(guessGearKind))].join(' ')

describe('guessGearKind', () => {
  it('recognises lights, sound, truss and cables', () => {
    expect(kind('Vzorka Par 12, LED spotlight with DMX', 'Vzorka HZ-9 Hazer DMX, water based', 'Vzorka 50 Half Coupler - 48-51 mm, includes screws')).toBe('light')
    expect(kind('Vzorka M1 - dynamic microphone, cardioid', 'Vzorka S20 boom mic stand', 'Vzorka Messmikrofon, Kugel', 'Vzorka B12, active loudspeaker')).toBe('audio')
    expect(kind('Vzorka T34 straight 4-point truss, 2 m', 'Vzorka Round Sling 2 t', 'Vzorka TrussCover 2m white')).toBe('truss')
    expect(kind('Vzorka Microphone cable 6m, XLR 3pin male', 'Vzorka Adapter - female XLR to jack', 'Vzorka Gummikabel 16A 10m', 'Vzorka D2 passive DI-Box')).toBe('cable')
  })

  it('does not take a case or a bag for the gear it is made for', () => {
    expect(kind('Vzorka Case 6x LED PAR, 7 mm plywood', 'Vzorka 4U Rack, 19" economy case', 'Vzorka carrying bag for 2 microphone stands', 'Vzorka 2U rack drawer')).toBe('general')
    expect(guessGearKind('Vzorka 19" LED rack light with gooseneck lamp')).toBe('light')
    expect(guessGearKind('Vzorka DriveRack - loudspeaker management system')).toBe('audio')
    expect(guessGearKind('Vzorka distance pole for satellite systems, steel, keeps the records safe')).toBe('audio')
  })

  it('puts connectors, tapes and lamps to consumables, but not finished cables', () => {
    expect(kind('Vzorka X3 - professional male XLR connector', 'Vzorka day glow tape for labelling', 'Vzorka 1000 W 230V Halogen Lamp', 'Vzorka cable straps, 20 x 200 mm', 'Vzorka M8 Nut, 10 pieces')).toBe('consumable')
    expect(guessGearKind('Vzorka audio cable, 2x jack plug to XLR connector')).toBe('cable')
  })

  it('knows power distribution, DJ gear and networks and leaves the rest general', () => {
    expect(kind('Vzorka Power Split 3, input CEE 16 A', 'Vzorka Stromverteiler 16A', 'Vzorka 19" Powerstrip - 8 sockets')).toBe('appliance')
    expect(guessGearKind('Vzorka Mix Twin, universal spherical stylus')).toBe('dj')
    expect(guessGearKind('Vzorka Pro Router, dual band')).toBe('it')
    expect(guessGearKind('Vzorka stage curtain 3 x 6 m')).toBe('stage')
    expect(guessGearKind('B-Stock with full warranty, Vzorka')).toBe('general')
  })
})
