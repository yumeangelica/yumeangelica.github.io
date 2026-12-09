import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKittyGifs, composeFrame } from '../../scripts/pixel-kitty/gif'
import { FRAMES, PALETTE } from '../../scripts/pixel-kitty/sprite'

const decorDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/assets/decor',
)

function matchesFile(bytes: Uint8Array, name: string): boolean {
  return Buffer.from(bytes).equals(readFileSync(join(decorDir, name)))
}

describe('pixel kitty sprite', () => {
  it('keeps the committed GIFs in sync with the pixel maps', () => {
    const { animated, still } = buildKittyGifs()

    expect(
      matchesFile(animated, 'kiisu-retro.gif'),
      'Run `bun run build:kitty` after editing scripts/pixel-kitty/sprite.ts',
    ).toBe(true)
    expect(
      matchesFile(still, 'kiisu-retro-still.gif'),
      'Run `bun run build:kitty` after editing scripts/pixel-kitty/sprite.ts',
    ).toBe(true)
  })

  it('draws every frame with palette keys on the 71×50 canvas PageHome expects', () => {
    const keys = new Set(Object.keys(PALETTE))

    for (const frame of FRAMES) {
      const rows = composeFrame(frame)
      expect(rows).toHaveLength(50)
      for (const row of rows) {
        expect(row).toHaveLength(71)
        expect([...row].filter((key) => !keys.has(key))).toEqual([])
      }
    }
  })
})
