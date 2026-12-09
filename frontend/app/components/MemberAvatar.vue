<script setup lang="ts">
import type { Member } from '~/types/board'

// A member's profile picture, or the first letter of their name if they have none.
defineProps<{ member: Member }>()
</script>

<template>
  <img v-if="member.avatarUrl" referrerpolicy="no-referrer" :src="member.avatarUrl" :alt="member.name" class="rounded-full">
  <span v-else class="flex items-center justify-center rounded-full bg-muted text-xs">{{ member.name[0] }}</span>
</template>
