<script setup lang="ts">
import { LogIn } from '@lucide/vue'

// Without a login there is nothing but the button to sign in.
const { user, loginUrl, loadUser } = useUser()
await callOnce('user', loadUser)
</script>

<template>
  <template v-if="user">
    <BoardView />
    <UserMenu />
  </template>
  <div v-else class="fixed inset-0 grid place-items-center">
    <Button as-child variant="outline" class="h-10 rounded-2xl bg-white px-4 shadow-xl">
      <a :href="loginUrl">
        <LogIn />
        Sign in with Google
      </a>
    </Button>
  </div>
</template>
