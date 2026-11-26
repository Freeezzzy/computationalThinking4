<script setup lang="ts">
import { LogOut } from '@lucide/vue'

const { user, logout } = useUser()
</script>

<template>
  <div v-if="user" class="fixed top-6 right-6 flex h-10 items-center gap-2 rounded-2xl border bg-white pr-1 pl-1.5 shadow-xl">
    <UserAvatar :user="user" class="size-7" />
    <span class="max-w-48 truncate text-sm font-medium">{{ user.name }}</span>
    <Button variant="ghost" size="icon-sm" class="rounded-xl" aria-label="Log out" @click="logout">
      <LogOut />
    </Button>
  </div>
</template>
