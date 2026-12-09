#!/usr/bin/env bun
/**
 * Regenerate the home page pixel kitty GIFs from `sprite.ts`:
 *   bun run build:kitty
 */
import { join } from 'node:path'
import { buildKittyGifs } from './gif'

const outDir = join(import.meta.dir, '../../public/assets/decor')
const { animated, still } = buildKittyGifs()

await Bun.write(join(outDir, 'kiisu-retro.gif'), animated)
await Bun.write(join(outDir, 'kiisu-retro-still.gif'), still)

console.log(
  `Pixel kitty: kiisu-retro.gif ${animated.length} B, kiisu-retro-still.gif ${still.length} B`,
)
