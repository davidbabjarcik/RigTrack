import type { DeviceKind } from './model'

export const PLATFORMS = ['ios', 'android', 'windows', 'mac', 'other'] as const
export type Platform = (typeof PLATFORMS)[number]

export const PLATFORM_LABELS: Record<Platform, string> = {
  ios: 'iPhone / iPad',
  android: 'Android',
  windows: 'Windows',
  mac: 'Mac',
  other: 'Iné zariadenie',
}

/**
 * Systém zariadenia, na ktorom je appka otvorená (podľa prehliadača). MAC adresu prehliadač nikdy neprezradí,
 * no systém áno – podľa neho ukážeme správny návod a predvyplníme druh zariadenia.
 */
export function detectPlatform(userAgent: string, touchPoints = 0): Platform {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios'
  // iPad s iPadOS sa hlási ako Mac, prezradí ho dotyková obrazovka.
  if (/Macintosh/.test(userAgent) && touchPoints > 1) return 'ios'
  if (/Android/.test(userAgent)) return 'android'
  if (/Windows/.test(userAgent)) return 'windows'
  if (/Macintosh|Mac OS X/.test(userAgent)) return 'mac'
  return 'other'
}

/** Predvyplnenie nového zariadenia podľa toho, na čom je appka otvorená. */
export function guessDevice(userAgent: string, touchPoints = 0): { kind: DeviceKind; name: string } {
  const platform = detectPlatform(userAgent, touchPoints)
  if (platform === 'ios') return /iPad/.test(userAgent) || /Macintosh/.test(userAgent) ? { kind: 'tablet', name: 'iPad' } : { kind: 'phone', name: 'iPhone' }
  if (platform === 'android') return /Mobile/.test(userAgent) ? { kind: 'phone', name: 'Android' } : { kind: 'tablet', name: 'Android tablet' }
  if (platform === 'windows') return { kind: 'laptop', name: 'Notebook (Windows)' }
  if (platform === 'mac') return { kind: 'laptop', name: 'MacBook' }
  return { kind: 'other', name: '' }
}

/** Kde nájsť MAC adresu a ako vypnúť súkromnú (náhodnú) adresu pre sieť akcie. */
export const MAC_GUIDE: Record<Platform, { find: string[]; privacy: string }> = {
  ios: {
    find: [
      'Nastavenia → Wi-Fi → ťuknite na ⓘ pri sieti → Adresa Wi-Fi (táto adresa platí pre túto sieť).',
      'Adresa samotného zariadenia: Nastavenia → Všeobecné → Informácie → Adresa Wi-Fi.',
    ],
    privacy: 'Pri sieti akcie (ⓘ) prepnite „Súkromná adresa Wi-Fi“ na Vypnuté, inak sa adresa môže meniť.',
  },
  android: {
    find: [
      'Nastavenia → Wi-Fi → ozubené koliesko pri sieti → Rozšírené / Podrobnosti → MAC adresa.',
      'Adresa samotného zariadenia: Nastavenia → Informácie o telefóne → Stav.',
    ],
    privacy: 'Pri sieti akcie nastavte Ochrana súkromia (Typ adresy MAC) na „Použiť MAC adresu zariadenia“.',
  },
  windows: {
    find: [
      'Nastavenia → Sieť a internet → Wi-Fi → Vlastnosti hardvéru → Fyzická adresa (MAC).',
      'Rýchlejšie: v príkazovom riadku (cmd) napíšte getmac /v – vypíše Wi-Fi aj ethernet.',
    ],
    privacy: 'Nastavenia → Sieť a internet → Wi-Fi → Náhodné hardvérové adresy: Vypnuté.',
  },
  mac: {
    find: [
      'Systémové nastavenia → Wi-Fi → Podrobnosti pri sieti → Adresa Wi-Fi.',
      'Rýchlejšie: podržte Option a kliknite na ikonu Wi-Fi v lište – adresa je hneď v zozname.',
    ],
    privacy: 'V Podrobnostiach siete akcie nastavte „Súkromná adresa Wi-Fi“ na Vypnuté.',
  },
  other: {
    find: ['MAC býva v nastaveniach siete (Wi-Fi → podrobnosti siete) alebo na štítku zariadenia či krabice – ten sa dá odfotiť.'],
    privacy: 'Ak má zariadenie „súkromnú“ alebo „náhodnú“ adresu, pre sieť akcie ju vypnite.',
  },
}
