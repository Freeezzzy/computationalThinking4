<script setup lang="ts">
import type { Component } from 'vue'
import type { BoardObject, GestureMode, ObjectTemplate, Rect } from '~/types/canvas-object'
import { House as HouseIcon } from '@lucide/vue'
import { CircleShape, PlainText, StickyNote } from '#components'

// Which component renders which variant of canvas object.
const VARIANTS: Record<BoardObject['type'], Component> = {
  'sticky-note': StickyNote,
  'text': PlainText,
  'circle': CircleShape,
}

const { objects, load, leave, addObject, resizeObject, updateText, updateStyle } = useBoard()
const { peers, share } = usePresence()
const board = await useBoards().getBoard(useRoute().params.id as string)
if (board) await load(board.id)
// Before the next page loads, so the overview no longer counts this user as on the board.
onBeforeRouteLeave(leave)

// Local UI state of this user; it is not part of the shared board state.
const scale = ref(1)
const offset = ref({ x: 0, y: 0 })
const selectedId = ref<string | null>(null)
const editingId = ref<string | null>(null)

const gesture = useObjectGesture(scale)
const follow = useFollow(scale, offset)
useShortcuts(selectedId, editingId)

// What someone else has selected is theirs until they let go: only one person edits an object at a time.
const lockedIds = computed(() => new Set(peers.value.map(peer => peer.selectedId)))
watch(selectedId, id => share({ selectedId: id }))

// The others see this cursor at the same spot on the board, so it is sent in canvas coordinates.
function onPointerMove(event: PointerEvent) {
  share({ cursor: { x: (event.clientX - offset.value.x) / scale.value, y: (event.clientY - offset.value.y) / scale.value } })
}

// Scrolling or zooming yourself ends following.
function onCanvasPointerDown() {
  selectedId.value = null
  follow.stop()
}

const selectedObject = computed(() => objects.value.find(object => object.id === selectedId.value))

// The context bar lives in screen space, centered above the selected object.
const contextBarPosition = computed(() => {
  const object = selectedObject.value
  if (!object) return {}
  const left = offset.value.x + (object.x + object.width / 2) * scale.value
  const top = offset.value.y + object.y * scale.value - 12
  return { left: `${left}px`, top: `${top}px` }
})

function onGrab(object: BoardObject, event: PointerEvent, mode: GestureMode) {
  if (lockedIds.value.has(object.id)) return
  selectedId.value = object.id
  if (editingId.value !== object.id) gesture.start(event, object, mode)
}

// New objects appear in the middle of the visible area and open straight into editing if they have text.
function onAdd(template: ObjectTemplate) {
  const centerX = (window.innerWidth / 2 - offset.value.x) / scale.value
  const centerY = (window.innerHeight / 2 - offset.value.y) / scale.value
  const id = addObject(template, centerX, centerY)
  onEdit(objects.value.find(object => object.id === id)!)
}

function onEdit(object: BoardObject) {
  if (lockedIds.value.has(object.id)) return
  selectedId.value = object.id
  if ('text' in object) editingId.value = object.id
}
</script>

<template>
  <div v-if="!board" class="flex h-screen flex-col items-center justify-center gap-4">
    <p>Dieses Board gibt es nicht, oder du bist kein Mitglied.</p>
    <Button as-child variant="outline">
      <NuxtLink to="/">Zur Übersicht</NuxtLink>
    </Button>
  </div>
  <div v-else>
    <InfiniteCanvas
      v-model:scale="scale"
      v-model:offset="offset"
      @pointerdown="onCanvasPointerDown"
      @wheel="follow.stop()"
      @pointermove="onPointerMove"
    >
      <component
        :is="VARIANTS[object.type]"
        v-for="object in objects"
        :key="object.id"
        :object="object"
        :selected="object.id === selectedId"
        :editing="object.id === editingId"
        @grab="(event: PointerEvent, mode: GestureMode) => onGrab(object, event, mode)"
        @edit="onEdit(object)"
        @edit-end="editingId = null"
        @text="(text: string) => updateText(object.id, text)"
        @resize="(rect: Rect) => resizeObject(object.id, rect)"
      />
      <PeerLayer :peers="peers" :objects="objects" :scale="scale" />
    </InfiniteCanvas>
    <ObjectContextBar
      v-if="selectedObject"
      :object="selectedObject"
      :style="contextBarPosition"
      @change="changes => updateStyle(selectedObject!.id, changes)"
    />
    <ObjectToolbar @add="onAdd" />
    <PeerAvatars :peers="peers" :following-id="follow.followingId.value" @follow="follow.toggle" />
    <NuxtLink
      to="/"
      aria-label="Back to all boards"
      class="fixed left-6 top-6 flex size-10 items-center justify-center rounded-xl border bg-white shadow-lg hover:bg-muted"
    >
      <HouseIcon class="size-5" />
    </NuxtLink>
  </div>
</template>
