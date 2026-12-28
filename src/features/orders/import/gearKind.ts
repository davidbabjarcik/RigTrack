import type { EquipmentKind } from '@/features/equipment/model'

type Rule = [EquipmentKind, RegExp]

/**
 * Slová zo začiatku popisu (anglicky aj nemecky). Prvé pravidlo, ktoré sedí, platí – kufre, zásuvky
 * a spotrebný materiál sú preto pred svetlami a zvukom („kufor na 6 svetiel“ nie je svetlo).
 */
const START_RULES: Rule[] = [
  ['appliance', /\bpower ?(split(ter)?|strip|box|supply|distribut\w*)\b|\b\w*verteiler\b|\bcee adapter\b/],
  ['dj', /\b(turntable|slipmat|stylus|cartridge|headshell|decksaver|cd (map|album|tank|player)|lp case|dj (controller|mixer|player))\b/],
  ['truss', /\btruss ?(covers?|adapter)\b|\bchain ?bag\b|\b(slings?|shackle|ratchet|lashing strap|steel pins?)\b/],
  ['consumable', /\b(cable (straps?|ties?|guide|management)|plastic cover|rubber ?(feet|foot|cap))\b/],
  ['general', /\b(\w*case|(?!driverack)\w*rack(?! ?light)|gigbag|backpack|drawer|rackschublade|rackblende|inlay|partition|dividing wall|castor|wheels?|sprung handle|panel key|covers?|cable (drum|tester|clamp)|battery ?box|laptop ?stand)\b|(^|\s)bag\b/],
]

const HEAD_RULES: Rule[] = [
  ['appliance', /\bpower (split|strip|distribut|twist splitter)\w*|\b\w*verteiler\b/],
  ['general', /\bcable tester\b/],
  ['light', /\b(half coupler|swivel coupler|self ?lock|hook clamp|slide (complete )?clamp|quick-change fastening)\b/],
  ['audio', /\b(distance pole|distanzrohr|antenna (splitter|rackmount|distribution)|microphone splitter|thread adapter|reducer flange|speaker stands?|mic(rophone)? (stand|clip|clamp|holder)s?)\b/],
  ['consumable', /\b(cable (guide|management)|kabelbinder|spannfix|tape|fluid|fog juice|batter(y|ies)|halogen lamp|leuchtmittel|lamp cp\d+|lifetime|screws?(?!-on)|schrauben?|nut|mutter|washer|paint|end cap|blanking plate|label|colou?red rings?|colou?r code ring|codierring|identification rings|dummy ?plug|speaker foam)\b/],
  // Konektor bez kábla: slovo „kábel“ alebo „adaptér“ pred ním znamená hotový kábel.
  ['consumable', /^(?!.*\b(\w*cable|\w*kabel|cord|\w*snake|adapt\w*)\b.*\b(plug|connector|socket|stecker|jack)\b).*\b(plug|connector|\w*socket|\w*stecker|buchse|receptacle|mini-jack|angled jack)\b/],
  ['cable', /\b(\w*cables?|\w*kabel|multicore|multipin|power cord|cat snake|(?!truss )adapt(er|or)\w*|feedthrough|gender changer|rj45 coupler|barrel adapter|(active|passive) di|di[- ]?box|split box)\b/],
  ['truss', /\b(\w*truss\w*|half ?cone|conical|base ?plate|chain hoist|wind[- ]?up|alu\w* pipe|rigging)\b/],
  ['stage', /\bstage (curtain|skirt|platform|deck|leg)\b/],
  ['it', /\b(router|access point|(network|ethernet|poe) switch|laptop|tablet)\b/],
]

/** Slová, ktoré určia druh aj hlbšie v popise. */
const TEXT_RULES: Rule[] = [
  ['dj', /\b(stylus|needle|vinyl|scratching|records)\b/],
  ['consumable', /\b(fe)?male connector\b/],
  ['audio', /\b(\w*microphones?|\w*mikrofon\w*|mics?|speakers?|loudspeakers?|lautsprecher|subwoofer|wireless system|headset|headphones?|in-ear|mixing console|equalizer|driverack|amplifier|stagebox|mixer|satellite systems|stativ\w*|violin|flute|windcover|grille|capsule|universal clip)\b/],
  ['light', /\b(led|par|dmx|haze|\w*hazer|fogger|smoke|laser|strobe|blinder|moving ?head|spot\w*|wash|beam|fresnel|barndoor|dimm\w+|mirror ?ball|wind (machine|generator)|art-?net|lighting|\w*lights?|gooseneck)\b/],
  ['video', /\b(hdmi|sdi|projector|video|camera)\b/],
]

/** Odhad druhu techniky z popisu tovaru; čo sa nedá určiť, ostane všeobecné a človek to môže zmeniť. */
export function guessGearKind(description: string): EquipmentKind {
  const text = description.replace(/^B-Stock\b[^,]*,\s*/i, '').toLowerCase()
  const match = (rules: Rule[], length: number) => rules.find(([, words]) => words.test(text.slice(0, length)))?.[0]
  return match(START_RULES, 45) ?? match(HEAD_RULES, 70) ?? match(TEXT_RULES, 130) ?? 'general'
}
