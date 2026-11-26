<script setup lang="ts">
import type { User } from '~/composables/useUser'

// The Google picture of a user, or the first letter of the name if there is none.
defineProps<{ user: User }>()
</script>

<template>
  <!-- Google only serves avatars to requests without a referrer. -->
  <img
    v-if="user.avatarUrl"
    :src="user.avatarUrl"
    :alt="user.name"
    referrerpolicy="no-referrer"
    class="rounded-full object-cover"
  >
  <span
    v-else
    :title="user.name"
    class="flex items-center justify-center rounded-full bg-muted text-xs font-semibold"
  >
    {{ user.name.charAt(0).toUpperCase() }}
  </span>
</template>
