<template>
  <footer role="contentinfo" :aria-label="$t('footer.ariaLabel')">{{ $t('footer.copyright', { year }) }}</footer>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'TheFooter',
  data() {
    return {
      year: new Date().getFullYear(),
    }
  },
})
</script>

<style>
footer {
  width: 100%;
  color: var(--color-text);
  text-align: center;
  padding: 20px 15px 24px;
  margin-top: clamp(24px, 4vw, 40px);
  font-size: 0.9rem;
  /* Soft hairline above, same divider language as the page sections */
  background: linear-gradient(to right, transparent, var(--color-primary-light), transparent) top center / min(420px, 70%) 1px no-repeat;
}

/* Decorative ♡ before the copyright; pseudo-content with empty alt so
   screen readers skip it */
footer::before {
  content: '♡  ' / '';
  color: var(--color-primary);
}

/* On narrow screens the fixed back-to-top button (TheBackToTop.vue: at most
   45px tall, 15–20px from the bottom) would cover the copyright at the end of
   the page, so the footer keeps a free lane for it under the text */
@media (max-width: 768px) {
  footer {
    padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  }
}

@media (max-width: 568px) {
  footer {
    font-size: 0.8rem;
    padding-top: 18px;
    padding-inline: 5px;
  }
}
</style>
