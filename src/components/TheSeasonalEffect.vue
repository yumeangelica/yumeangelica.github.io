<template>
  <div class="seasonal-effect" :class="{ 'seasonal-effect--blossoms': showBlossoms }">
    <div v-if="enabled" class="seasonal-layer" aria-hidden="true">
      <span v-for="(particle, index) in particles" :key="index" class="seasonal-particle" :style="particle" />
    </div>
    <button
      type="button"
      class="seasonal-toggle"
      :aria-label="label"
      :aria-pressed="enabled"
      :title="label"
      @click="enabled = !enabled"
    >
      <span aria-hidden="true">{{ showBlossoms ? '🌸' : '❄︎' }}</span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

const SNOW_PARTICLE_COUNT = 96
const BLOSSOM_PARTICLE_COUNT = 24
const BLOSSOM_START = '03-21T00:00:00+09:00'
const SNOW_START = '11-01T00:00:00+02:00'
// Longer delays overflow the browser's signed 32-bit timeout.
const MAX_TIMEOUT_MS = 2 ** 31 - 1

function getSeason(now: number) {
  const year = new Date(now).getUTCFullYear()
  const blossomStart = Date.parse(`${year}-${BLOSSOM_START}`)
  const snowStart = Date.parse(`${year}-${SNOW_START}`)

  if (now < blossomStart) {
    return { showBlossoms: false, nextChange: blossomStart }
  }
  if (now < snowStart) return { showBlossoms: true, nextChange: snowStart }
  return {
    showBlossoms: false,
    nextChange: Date.parse(`${year + 1}-${BLOSSOM_START}`),
  }
}

export default defineComponent({
  name: 'TheSeasonalEffect',
  data() {
    return {
      enabled: true,
      showBlossoms: getSeason(Date.now()).showBlossoms,
      seasonTimer: undefined as number | undefined,
    }
  },
  computed: {
    particles() {
      const count = this.showBlossoms
        ? BLOSSOM_PARTICLE_COUNT
        : SNOW_PARTICLE_COUNT

      return Array.from({ length: count }, (_, index) => {
        const depth = Math.random()
        const duration = 30 - depth * 14

        return {
          left: `${((index + Math.random()) / count) * 100}%`,
          '--particle-size': `${3 + depth * 5}px`,
          '--particle-drift': `${4 + Math.random() * 8}px`,
          animationDuration: `${duration}s`,
          animationDelay: `${-Math.random() * duration}s`,
          opacity: 0.45 + depth * 0.4,
        }
      })
    },
    label(): string {
      return this.showBlossoms
        ? this.$t('seasonalEffect.blossoms')
        : this.$t('seasonalEffect.snowfall')
    },
  },
  mounted() {
    this.scheduleSeasonChange()
  },
  beforeUnmount() {
    window.clearTimeout(this.seasonTimer)
  },
  methods: {
    scheduleSeasonChange() {
      const now = Date.now()
      const { showBlossoms, nextChange } = getSeason(now)
      this.showBlossoms = showBlossoms
      this.seasonTimer = window.setTimeout(
        this.scheduleSeasonChange,
        Math.min(nextChange - now, MAX_TIMEOUT_MS),
      )
    },
  },
})
</script>

<style scoped>
.seasonal-layer {
  --fall-distance: calc(100vh + 24px);
  position: fixed;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
}

.seasonal-particle {
  --sway: var(--particle-drift);
  --turn: 0turn;
  position: absolute;
  top: -16px;
  width: var(--particle-size);
  height: var(--particle-size);
  border-radius: 50%;
  background-color: var(--color-white);
  box-shadow: 0 0 2px var(--color-primary);
  animation: seasonal-fall linear infinite;
}

.seasonal-effect:not(.seasonal-effect--blossoms) .seasonal-particle:nth-child(5n + 1) {
  width: calc(var(--particle-size) + 1px);
  height: calc(var(--particle-size) + 1px);
  box-shadow: 0 0 2px var(--color-primary), 0 0 1px var(--color-primary);
}

.seasonal-effect--blossoms .seasonal-particle {
  --sway: calc(var(--particle-drift) * 2.5);
  --turn: 1turn;
  width: calc(var(--particle-size) * 1.3);
  height: calc(var(--particle-size) * 1.8);
  border-radius: 65% 35% 70% 30% / 65% 45% 55% 35%;
  background: linear-gradient(145deg, var(--color-surface-pink), var(--color-primary-light) 55%, var(--color-primary));
  box-shadow: 0 0 1px var(--color-primary-light);
}

.seasonal-effect--blossoms .seasonal-particle:nth-child(3n) {
  --turn: -1turn;
}

@keyframes seasonal-fall {
  0% {
    transform: translate(0, 0) rotate(0turn);
  }
  25% {
    transform: translate(var(--sway), calc(var(--fall-distance) * 0.25)) rotate(calc(var(--turn) * 0.25));
  }
  50% {
    transform: translate(0, calc(var(--fall-distance) * 0.5)) rotate(calc(var(--turn) * 0.5));
  }
  75% {
    transform: translate(calc(-1 * var(--sway)), calc(var(--fall-distance) * 0.75)) rotate(calc(var(--turn) * 0.75));
  }
  100% {
    transform: translate(0, var(--fall-distance)) rotate(var(--turn));
  }
}

@supports (height: 100dvh) {
  .seasonal-layer {
    --fall-distance: calc(100dvh + 24px);
  }
}

.seasonal-toggle {
  position: absolute;
  top: 50%;
  left: max(10px, env(safe-area-inset-left, 0px));
  transform: translateY(-50%);
  z-index: 3;
  display: grid;
  place-items: center;
  width: var(--tap-target-size);
  height: var(--tap-target-size);
  padding: 0;
  border: 1px solid var(--color-primary);
  border-radius: 50%;
  background-color: var(--color-background);
  color: var(--color-primary-dark);
  font: 22px / 1 system-ui, sans-serif;
  cursor: pointer;
}

.seasonal-toggle[aria-pressed="true"] {
  background-color: var(--color-primary-light);
}

.seasonal-toggle[aria-pressed="false"]::after {
  position: absolute;
  width: 23px;
  height: 2px;
  background-color: currentColor;
  transform: rotate(-45deg);
  content: "";
}

@media (max-width: 767.98px) {
  .seasonal-particle:nth-child(even) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce), (forced-colors: active) {
  .seasonal-effect {
    display: none;
  }
}
</style>
