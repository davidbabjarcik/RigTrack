import type { PatchLine } from './model'
import type { OutputLine } from './outputs'
import { BOXES, CONSOLES, parseOut, portInputs, portOf, portOutputs, type ConsoleSetup, type Port } from './x32Routing'

// Patch sheet zostavy X32 / M32: pre pult a každý stagebox, čo je zapojené v ktorom vstupe a výstupe.
// Podklad pre technika na pódiu (kam strčiť kábel) aj pre nákres zapojenia.

export type SheetInput = { n: number; channel: number; name: string; phantom: boolean }
export type SheetOutput = { n: number; name: string; mix: string }
export type DeviceSheet = {
  port: Port
  /** „Behringer X32“, „AES50 A – Stage L“. */
  title: string
  model: string
  inputCount: number
  outputCount: number
  inputs: SheetInput[]
  outputs: SheetOutput[]
}

export function patchSheet(
  lines: Pick<PatchLine, 'channel' | 'name' | 'stagebox' | 'stageboxInput' | 'phantom'>[],
  outputs: Pick<OutputLine, 'id' | 'name' | 'mix' | 'stereo'>[],
  setup: ConsoleSetup,
): DeviceSheet[] {
  const ports: Port[] = ['L', ...(setup.aes50a.type !== 'none' ? (['A'] as const) : []), ...(setup.aes50b.type !== 'none' ? (['B'] as const) : [])]
  return ports.map((port) => {
    const box = port === 'A' ? setup.aes50a : port === 'B' ? setup.aes50b : null
    const model = box ? BOXES[box.type].label : CONSOLES[setup.model].label
    const inputCount = portInputs(port, setup)
    const outputCount = portOutputs(port, setup)
    const inputs = lines
      .filter((line) => line.stageboxInput && line.stageboxInput <= inputCount && portOf(line.stagebox, setup) === port)
      .map((line) => ({ n: line.stageboxInput!, channel: line.channel, name: line.name, phantom: line.phantom }))
      .sort((a, b) => a.n - b.n || a.channel - b.channel)
    const jacks: SheetOutput[] = []
    for (const output of outputs) {
      const jack = setup.outs[output.id] ? parseOut(setup.outs[output.id]) : null
      if (!jack || jack.port !== port) continue
      const sides = output.stereo ? [' L', ' R'] : ['']
      sides.forEach((side, index) => {
        if (jack.n + index <= outputCount) jacks.push({ n: jack.n + index, name: `${output.name}${side}`, mix: output.mix })
      })
    }
    jacks.sort((a, b) => a.n - b.n)
    const title = box ? `AES50 ${port} – ${box.name.trim() || model}` : model
    return { port, title, model, inputCount, outputCount, inputs, outputs: jacks }
  })
}
