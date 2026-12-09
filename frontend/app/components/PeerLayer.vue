<script setup lang="ts">
import type { BoardObject } from '~/types/canvas-object'
import type { Peer } from '~/types/presence'

// Drawn on the canvas, above the objects: the others' cursors and what they have selected.
// Names and cursors keep their size on screen, however far the board is zoomed.
const props = defineProps<{ peers: readonly Peer[]; objects: readonly BoardObject[]; scale: number }>()

const selections = computed(() => props.peers.flatMap((peer) => {
  const object = props.objects.find(candidate => candidate.id === peer.selectedId)
  return object ? [{ peer, object }] : []
}))
</script>

<template>
  <div class="pointer-events-none">
    <div
      v-for="{ peer, object } in selections"
      :key="`selection-${peer.id}`"
      class="absolute"
      :style="{
        left: `${object.x}px`,
        top: `${object.y}px`,
        width: `${object.width}px`,
        height: `${object.height}px`,
        outline: `${2 / scale}px solid ${peerColor(peer.id)}`,
      }"
    >
      <span
        class="absolute bottom-full left-0 mb-1 origin-bottom-left whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium text-white"
        :style="{ background: peerColor(peer.id), transform: `scale(${1 / scale})` }"
      >{{ peer.user.name }}</span>
    </div>

    <template v-for="peer in peers" :key="`cursor-${peer.id}`">
      <div
        v-if="peer.cursor"
        class="absolute left-0 top-0 origin-top-left"
        :style="{ transform: `translate(${peer.cursor.x}px, ${peer.cursor.y}px) scale(${1 / scale})` }"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z" :fill="peerColor(peer.id)" stroke="white" stroke-width="1.5" stroke-linejoin="round" />
        </svg>
        <span
          class="absolute left-4 top-4 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium text-white"
          :style="{ background: peerColor(peer.id) }"
        >{{ peer.user.name }}</span>
      </div>
    </template>
  </div>
</template>
