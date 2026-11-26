<script setup lang="ts">
import type { User } from '~/composables/useUser'

// The members of a board as overlapping avatars; beyond MAX_SHOWN only the count is shown.
const MAX_SHOWN = 3

const props = defineProps<{ members: readonly User[] }>()

const shown = computed(() => props.members.slice(0, MAX_SHOWN))
const hidden = computed(() => props.members.length - shown.value.length)
</script>

<template>
  <span class="flex items-center -space-x-1.5" :aria-label="members.map(member => member.name).join(', ')">
    <UserAvatar
      v-for="(member, index) in shown"
      :key="index"
      :user="member"
      class="size-5 text-[10px] ring-2 ring-white"
    />
    <span v-if="hidden > 0" class="pl-2.5 text-xs text-muted-foreground">+{{ hidden }}</span>
  </span>
</template>
