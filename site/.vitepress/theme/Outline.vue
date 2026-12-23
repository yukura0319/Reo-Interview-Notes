<script setup>
import { onMounted, onUnmounted, ref, nextTick } from 'vue'

const props = defineProps({ headers: Array })
const entries = props.headers.flatMap(h => [h, ...h.children])
const panel = ref()
const active = ref('')
let headings = []
let observer

function track() {
  if (!panel.value?.offsetWidth || !headings.length) return
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const current = bottom ? headings.at(-1) :
    headings.findLast(el => el.getBoundingClientRect().top <= 48) || headings[0]
  if (active.value === current.id) return
  active.value = current.id
  nextTick(() => {
    const link = panel.value?.querySelector('[aria-current]')
    if (!link) return
    const top = link.offsetTop - panel.value.scrollTop
    if (top < 0 || top + link.offsetHeight > panel.value.clientHeight)
      panel.value.scrollTop = link.offsetTop - panel.value.clientHeight / 3
  })
}

onMounted(() => {
  headings = entries.map(h => document.getElementById(h.slug)).filter(Boolean)
  observer = new ResizeObserver(track)
  observer.observe(panel.value)
  observer.observe(document.querySelector('.vp-doc'))
  window.addEventListener('scroll', track, { passive: true })
})
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('scroll', track)
})
</script>

<template>
  <nav class="outline" aria-label="本页目录" ref="panel">
    <strong>本页目录</strong>
    <a v-for="h in entries" :key="h.slug" :href="h.link"
      :class="{ nested: h.level === 3 }"
      :aria-current="active === h.slug ? 'location' : undefined">{{ h.title }}</a>
  </nav>
</template>
