<script setup lang="ts">
import type { Peer } from '~/types/presence'

// Everyone else on the board, top right. Clicking someone follows them.
defineProps<{ peers: readonly Peer[]; followingId: string | null }>()
const emit = defineEmits<{ follow: [id: string] }>()
</script>

<template>
  <div v-if="peers.length" class="fixed right-6 top-6 flex items-center gap-1 rounded-xl border bg-white p-1 shadow-lg">
    <button
      v-for="peer in peers"
      :key="peer.id"
      type="button"
      :title="peer.id === followingId ? `Du folgst ${peer.user.name}` : `${peer.user.name} folgen`"
      :aria-label="`${peer.user.name} folgen`"
      :aria-pressed="peer.id === followingId"
      class="flex size-10 items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-muted"
      @click="emit('follow', peer.id)"
    >
      <MemberAvatar
        :member="peer.user"
        class="size-8 ring-offset-1"
        :class="peer.id === followingId ? 'ring-[3px]' : 'ring-2'"
        :style="{ '--tw-ring-color': peerColor(peer.id) }"
      />
    </button>
  </div>
</template>
