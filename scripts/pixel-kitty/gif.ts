/**
 * Turns the pixel maps in `sprite.ts` into GIF89a bytes, the old-school way:
 * one global palette, a transparent index, full frames with "restore to
 * background" disposal and a NETSCAPE loop block. No dependencies, so the
 * build script and the sync test produce byte-identical output.
 */
import { BASE, FRAMES, type KittyFrame, PALETTE, STILL_FRAME } from './sprite'

interface GifFrame {
  rows: readonly string[]
  /** 1/100 s */
  delay: number
}

const KEYS = Object.keys(PALETTE)
const INDEX_BY_KEY = new Map(KEYS.map((key, index) => [key, index]))
const TRANSPARENT_INDEX = KEYS.indexOf('.')
/** Bits per pixel: the GIF palette must have a power-of-two size (min 4) */
const BITS = Math.max(2, Math.ceil(Math.log2(KEYS.length)))

/** Split a template-literal map into rows, dropping only its outer newlines */
export function mapRows(map: string): string[] {
  return map.replace(/^\n/, '').replace(/\n$/, '').split('\n')
}

/** BASE with the frame's overlays stamped on top, as rows of palette keys */
export function composeFrame(frame: KittyFrame): string[] {
  const grid = mapRows(BASE).map((row) => [...row])
  const width = grid[0]?.length ?? 0

  grid.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(
        `BASE row ${y} is ${row.length} px wide, expected ${width}`,
      )
    }
  })

  for (const [map, left, top] of frame.overlays) {
    mapRows(map).forEach((line, dy) => {
      ;[...line].forEach((key, dx) => {
        if (key === '_') return
        const row = grid[top + dy]
        const x = left + dx
        if (!row || x < 0 || x >= width) {
          throw new Error(`Overlay pixel (${x}, ${top + dy}) is outside BASE`)
        }
        row[x] = key
      })
    })
  }

  return grid.map((row) => row.join(''))
}

function lzwEncode(indices: readonly number[], minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize
  const endCode = clearCode + 1
  const out: number[] = []
  let codeSize = minCodeSize + 1
  let buffer = 0
  let bits = 0

  const emit = (code: number): void => {
    buffer |= code << bits
    bits += codeSize
    while (bits >= 8) {
      out.push(buffer & 0xff)
      buffer >>>= 8
      bits -= 8
    }
  }

  let table = new Map<number, number>()
  let nextCode = endCode + 1
  let prefix = -1
  emit(clearCode)

  for (const pixel of indices) {
    if (prefix === -1) {
      prefix = pixel
      continue
    }
    const key = prefix * 256 + pixel
    const known = table.get(key)
    if (known !== undefined) {
      prefix = known
      continue
    }
    emit(prefix)
    if (nextCode === 4096) {
      // Table full: start over, like every classic GIF encoder
      emit(clearCode)
      table = new Map()
      nextCode = endCode + 1
      codeSize = minCodeSize + 1
    } else {
      if (nextCode >= 1 << codeSize) codeSize += 1
      table.set(key, nextCode)
      nextCode += 1
    }
    prefix = pixel
  }

  if (prefix !== -1) emit(prefix)
  emit(endCode)
  if (bits > 0) out.push(buffer & 0xff)
  return out
}

function encodeGif(frames: readonly GifFrame[], loop: boolean): Uint8Array {
  const first = frames[0]
  if (!first) throw new Error('A GIF needs at least one frame')
  const width = first.rows[0]?.length ?? 0
  const height = first.rows.length
  const bytes: number[] = []
  const u16 = (value: number): void => {
    bytes.push(value & 0xff, (value >> 8) & 0xff)
  }

  // Header + logical screen with a global colour table of 2^BITS entries
  for (const char of 'GIF89a') bytes.push(char.charCodeAt(0))
  u16(width)
  u16(height)
  bytes.push(0xf0 | (BITS - 1), 0, 0)
  for (let index = 0; index < 1 << BITS; index += 1) {
    const hex = Object.values(PALETTE)[index] ?? '000000'
    bytes.push(
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    )
  }

  if (loop) {
    // NETSCAPE2.0 application extension: loop forever
    bytes.push(0x21, 0xff, 0x0b)
    for (const char of 'NETSCAPE2.0') bytes.push(char.charCodeAt(0))
    bytes.push(0x03, 0x01, 0x00, 0x00, 0x00)
  }

  for (const frame of frames) {
    if (frame.rows.length !== height) {
      throw new Error('Every frame must be the same size')
    }
    const indices = frame.rows.flatMap((row) =>
      [...row].map((key) => {
        const index = INDEX_BY_KEY.get(key)
        if (index === undefined) {
          throw new Error(`"${key}" is not a PALETTE key`)
        }
        return index
      }),
    )

    // Graphic control: disposal 2 (restore to background) + transparency
    bytes.push(0x21, 0xf9, 0x04, 0x09)
    u16(frame.delay)
    bytes.push(TRANSPARENT_INDEX, 0x00)

    // Full-canvas image descriptor, no local palette, not interlaced
    bytes.push(0x2c)
    u16(0)
    u16(0)
    u16(width)
    u16(height)
    bytes.push(0x00)

    const data = lzwEncode(indices, BITS)
    bytes.push(BITS)
    for (let offset = 0; offset < data.length; offset += 255) {
      const chunk = data.slice(offset, offset + 255)
      bytes.push(chunk.length, ...chunk)
    }
    bytes.push(0x00)
  }

  bytes.push(0x3b)
  return Uint8Array.from(bytes)
}

/** The looping animation and its still frame, ready to write to disk */
export function buildKittyGifs(): { animated: Uint8Array; still: Uint8Array } {
  if (TRANSPARENT_INDEX === -1) throw new Error('PALETTE needs a "." entry')
  const frames = FRAMES.map((frame) => ({
    rows: composeFrame(frame),
    delay: frame.delay,
  }))
  const still = frames[STILL_FRAME]
  if (!still) throw new Error(`STILL_FRAME ${STILL_FRAME} does not exist`)

  return {
    animated: encodeGif(frames, true),
    still: encodeGif([{ rows: still.rows, delay: 0 }], false),
  }
}
