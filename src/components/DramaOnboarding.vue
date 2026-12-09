<template>
  <Teleport to="body">
    <Transition name="guide-fade">
      <div v-if="open && step" class="guide-overlay" @pointerdown.self.prevent>
        <div v-if="spotlight" class="guide-spotlight" :style="spotlightStyle" aria-hidden="true"></div>
        <div v-else class="guide-backdrop" aria-hidden="true"></div>

        <section ref="card" class="guide-card" :style="cardStyle" role="dialog" aria-modal="true"
          aria-label="漫剧创作新手指引" @keydown="handleKeydown">
          <div class="guide-copy-area" aria-live="polite">
            <Transition name="guide-copy">
              <div :key="stepIndex" class="guide-copy">
                <p class="guide-step">第 {{ stepIndex + 1 }} 步 / 共 {{ steps.length }} 步</p>
                <h2>{{ step.title }}</h2>
                <p class="guide-description">{{ step.description }}</p>
              </div>
            </Transition>
          </div>

          <div class="guide-progress" aria-hidden="true">
            <span v-for="(_, index) in steps" :key="index" :class="{ reached: index <= stepIndex }"></span>
          </div>

          <div class="guide-actions">
            <button type="button" class="guide-skip" @click="emit('close')">跳过指引</button>
            <button v-if="stepIndex > 0" type="button" class="guide-previous" @click="goTo(stepIndex - 1)">上一步</button>
            <button ref="primary" type="button" class="guide-next" @click="advance">
              {{ stepIndex === steps.length - 1 ? '完成' : '下一步' }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({ open: Boolean, steps: { type: Array, required: true } })
const emit = defineEmits(['close'])

const edge = 12
const gap = 14
const stepIndex = ref(0)
const step = computed(() => props.steps[stepIndex.value])
const card = ref(null)
const primary = ref(null)
const spotlight = ref(null)
const cardPosition = ref(null)
let returnFocus

const spotlightStyle = computed(() => {
  const { left, top, right, bottom } = spotlight.value
  return { translate: `${left}px ${top}px`, width: `${right - left}px`, height: `${bottom - top}px` }
})
const cardStyle = computed(() => {
  if (!cardPosition.value) return { visibility: 'hidden' }
  const { left, top } = cardPosition.value
  return { translate: `${left}px ${top}px` }
})

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function updateLayout(element, targets) {
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = window.innerHeight
  const visible = targets.map(target => target.getBoundingClientRect()).filter(rect =>
    rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0 && rect.left < viewportWidth && rect.top < viewportHeight
  )
  const bounds = visible.length ? {
    left: clamp(Math.min(...visible.map(rect => rect.left)) - 5, 2, viewportWidth - 2),
    top: clamp(Math.min(...visible.map(rect => rect.top)) - 5, 2, viewportHeight - 2),
    right: clamp(Math.max(...visible.map(rect => rect.right)) + 5, 2, viewportWidth - 2),
    bottom: clamp(Math.max(...visible.map(rect => rect.bottom)) + 5, 2, viewportHeight - 2)
  } : null
  spotlight.value = bounds

  const { offsetWidth: width, offsetHeight: height } = element
  const maxX = viewportWidth - width - edge
  const maxY = viewportHeight - height - edge
  if (!bounds) {
    cardPosition.value = { left: clamp((viewportWidth - width) / 2, edge, maxX), top: clamp((viewportHeight - height) / 2, edge, maxY) }
    return
  }

  const sideY = clamp(bounds.top + Math.min(30, (bounds.bottom - bounds.top - height) / 2), edge, maxY)
  const verticalX = clamp((bounds.left + bounds.right - width) / 2, edge, maxX)
  const placements = [
    { left: bounds.right + gap, top: sideY },
    { left: bounds.left - gap - width, top: sideY },
    { left: verticalX, top: bounds.bottom + gap },
    { left: verticalX, top: bounds.top - gap - height }
  ]
  cardPosition.value = placements.find(({ left, top }) => left >= edge && left <= maxX && top >= edge && top <= maxY)
    || { left: verticalX, top: bounds.top < viewportHeight - bounds.bottom ? maxY : edge }
}

function revealTarget(target) {
  if (!target) return
  const rect = target.getBoundingClientRect()
  if (rect.top >= edge && (rect.bottom <= window.innerHeight - edge || rect.height >= window.innerHeight - edge * 2)) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
}

watch(() => props.open, async (open) => {
  if (open) {
    returnFocus = document.activeElement
    stepIndex.value = 0
    spotlight.value = null
    cardPosition.value = null
  }
  await nextTick()
  if (open !== props.open) return
  if (open) primary.value?.focus({ preventScroll: true })
  else if (returnFocus?.isConnected && returnFocus !== document.body) {
    returnFocus.focus({ preventScroll: true })
    if (document.activeElement === returnFocus) revealTarget(returnFocus)
  }
}, { immediate: true })

watch([() => props.open, step, card], ([open, current, element], _, onCleanup) => {
  if (!open || !current || !element) return
  const targets = current.targets.filter(target => target?.isConnected)
  let frame = 0
  function queueLayout() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0
      updateLayout(element, targets)
    })
  }

  updateLayout(element, targets)
  revealTarget(targets[0])
  const observer = new ResizeObserver(queueLayout)
  observer.observe(element)
  targets.forEach(target => observer.observe(target))
  window.addEventListener('resize', queueLayout)
  window.addEventListener('scroll', queueLayout, true)
  onCleanup(() => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('resize', queueLayout)
    window.removeEventListener('scroll', queueLayout, true)
  })
}, { flush: 'post' })

async function goTo(index) {
  stepIndex.value = index
  await nextTick()
  if (!card.value?.contains(document.activeElement)) primary.value?.focus({ preventScroll: true })
}

function advance() {
  if (stepIndex.value === props.steps.length - 1) emit('close')
  else goTo(stepIndex.value + 1)
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('close')
  } else if (event.key === 'Tab') {
    const buttons = card.value.querySelectorAll('button')
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault()
      const destination = event.shiftKey ? last : first
      destination.focus()
    }
  }
}
</script>

<style scoped>
.guide-overlay {
  --guide-ease: cubic-bezier(.22, .72, .24, 1);
  position: fixed;
  inset: 0;
  z-index: 1600;
  isolation: isolate;
}
.guide-backdrop {
  position: absolute;
  inset: 0;
  background: #100b1bb0;
  pointer-events: none;
}
.guide-spotlight {
  position: absolute;
  inset: 0 auto auto 0;
  border: 2px solid #a98afc;
  border-radius: 12px;
  box-shadow: 0 0 0 3px #b090ff44, 0 0 0 200vmax #100b1bb0;
  pointer-events: none;
  transition: translate 350ms var(--guide-ease), width 350ms var(--guide-ease), height 350ms var(--guide-ease);
}
.guide-card {
  position: absolute;
  inset: 0 auto auto 0;
  width: min(340px, calc(100% - 24px));
  max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px);
  overflow: auto;
  padding: 17px;
  border: 1px solid #554475;
  border-radius: 14px;
  background: #261e38;
  color: #fbf9ff;
  box-shadow: 0 14px 46px #140d2466;
  transition: translate 350ms var(--guide-ease);
}
.guide-copy-area { display: grid; }
.guide-copy { grid-area: 1 / 1; min-width: 0; }
.guide-copy h2 { margin: 4px 0 7px; font-size: 17px; font-weight: 700; }
.guide-step { margin: 0; color: #d0bcff; font-size: 12px; font-weight: 650; }
.guide-description { margin: 0; color: #ded6ee; font-size: 13px; line-height: 1.6; }
.guide-progress { display: flex; gap: 5px; margin: 15px 0 12px; }
.guide-progress span { flex: 1; height: 3px; border-radius: 3px; background: #554765; transition: background 220ms ease; }
.guide-progress .reached { background: #ae91f8; }
.guide-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.guide-actions button {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.guide-actions button:focus-visible { outline: 2px solid #d9c6ff; outline-offset: 2px; }
.guide-actions .guide-skip { padding-left: 0; margin-right: auto; color: #e1d8f0; }
.guide-skip:hover { text-decoration: underline; }
.guide-actions .guide-previous { border-color: #685580; }
.guide-previous:hover { background: #3a2e51; }
.guide-actions .guide-next { background: #714be5; color: #fff; }
.guide-next:hover { background: #7c55ef; }
.guide-fade-enter-active, .guide-fade-leave-active { transition: opacity 230ms var(--guide-ease); }
.guide-fade-enter-active .guide-card, .guide-fade-leave-active .guide-card {
  transition: translate 350ms var(--guide-ease), transform 260ms var(--guide-ease);
}
.guide-fade-enter-from, .guide-fade-leave-to { opacity: 0; }
.guide-fade-enter-from .guide-card, .guide-fade-leave-to .guide-card { transform: translateY(8px) scale(.98); }
.guide-copy-enter-active, .guide-copy-leave-active { transition: opacity 150ms ease, transform 220ms var(--guide-ease); }
.guide-copy-enter-from { opacity: 0; transform: translateY(5px); }
.guide-copy-leave-to { opacity: 0; transform: translateY(-4px); }
@media (prefers-reduced-motion: reduce) {
  .guide-overlay, .guide-overlay * { transition: none !important; }
}
</style>
