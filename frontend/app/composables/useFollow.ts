import type { Rect } from '~/types/canvas-object'
import type { Point } from '~/types/presence'

// Following someone means seeing what they see. So everyone shares their own view
// (the visible part of the board, in canvas coordinates), and whoever follows copies it.
// Scrolling or zooming yourself ends following; the page calls stop() for that.
export function useFollow(scale: Ref<number>, offset: Ref<Point>) {
  const { peers, share } = usePresence()
  const followingId = ref<string | null>(null)
  const followed = computed(() => peers.value.find(peer => peer.id === followingId.value))

  function ownView(): Rect {
    return {
      x: -offset.value.x / scale.value,
      y: -offset.value.y / scale.value,
      width: window.innerWidth / scale.value,
      height: window.innerHeight / scale.value,
    }
  }

  // Fits their view into this window, centered. Windows differ in size, so the zoom may differ a bit.
  function show(view: Rect) {
    const nextScale = Math.min(window.innerWidth / view.width, window.innerHeight / view.height)
    scale.value = nextScale
    offset.value = {
      x: window.innerWidth / 2 - (view.x + view.width / 2) * nextScale,
      y: window.innerHeight / 2 - (view.y + view.height / 2) * nextScale,
    }
  }

  watch([scale, offset], () => share({ view: ownView() }), { immediate: true })
  watch(() => followed.value?.view, (view) => {
    if (view) show(view)
  }, { immediate: true })
  // Whoever is followed may leave the board.
  watch(followed, (peer) => {
    if (!peer) followingId.value = null
  })

  // Clicking the followed person again stops following.
  function toggle(id: string) {
    followingId.value = followingId.value === id ? null : id
  }

  function stop() {
    followingId.value = null
  }

  return { followingId: readonly(followingId), toggle, stop }
}
