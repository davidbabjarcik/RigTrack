import { lookup } from './i18n'

// Poistka pre angličtinu: čo sa zobrazí a slovník to pozná, prepíše sa aj vtedy, keď text v kóde nie je obalený
// v tx() (napr. názvy zo zoznamov mimo obrazoviek). Mení len text a popisy (placeholder, title, aria-label, alt) –
// nikdy hodnoty polí. Časti s data-no-translate (hárky na tlač) ostávajú po slovensky.

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const
/** Obsah týchto prvkov je text používateľa alebo kód: ten sa neprekladá, len ich popisy (placeholder, title…). */
const KEEP_CONTENT = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE'])
/** Verejné stránky na odkaz (bez podpriečinka appky): prekladajú sa samy cez tx(), dokumenty pre klienta ostávajú po slovensky. */
export const PUBLIC_PATH = /^\/(o|z|u|h|k|d|r)\//

function skipped(node: Node | null): boolean {
  for (let el = node instanceof Element ? node : node?.parentElement; el; el = el.parentElement) {
    if ((el !== node && KEEP_CONTENT.has(el.tagName)) || (el instanceof HTMLElement && el.isContentEditable) || el.hasAttribute('data-no-translate')) return true
  }
  return false
}

function translateText(node: Text) {
  const value = node.nodeValue ?? ''
  const core = value.trim()
  if (core.length < 2) return
  const english = lookup(core)
  if (english === undefined || english === core) return
  const start = value.indexOf(core)
  node.nodeValue = value.slice(0, start) + english + value.slice(start + core.length)
}

function translateAttrs(el: Element) {
  for (const name of ATTRS) {
    const value = el.getAttribute(name)
    if (!value) continue
    const english = lookup(value.trim())
    if (english !== undefined && english !== value) el.setAttribute(name, english)
  }
}

function translateTree(root: Node) {
  if (skipped(root)) return
  if (root.nodeType === Node.TEXT_NODE) return translateText(root as Text)
  if (!(root instanceof Element)) return
  translateAttrs(root)
  if (KEEP_CONTENT.has(root.tagName)) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) => {
      if (!(node instanceof Element)) return NodeFilter.FILTER_ACCEPT
      if (node.hasAttribute('data-no-translate')) return NodeFilter.FILTER_REJECT
      if (!KEEP_CONTENT.has(node.tagName)) return NodeFilter.FILTER_ACCEPT
      translateAttrs(node)
      return NodeFilter.FILTER_REJECT
    },
  })
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) translateText(node as Text)
    else translateAttrs(node as Element)
  }
}

/** Zapne poistku na celej stránke; vráti funkciu, ktorá ju vypne. */
export function startDomTranslation(root: HTMLElement = document.body, isPublicPage: () => boolean = () => false): () => void {
  const run = (node: Node) => {
    if (!isPublicPage()) translateTree(node)
  }
  run(root)
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') run(mutation.target)
      else if (mutation.type === 'attributes') run(mutation.target)
      else mutation.addedNodes.forEach(run)
    }
  })
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })
  return () => observer.disconnect()
}
