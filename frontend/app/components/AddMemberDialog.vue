<script setup lang="ts">
// Adds someone to a board by email. Stays open with a message if the backend says no.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ boardId: string; boardName: string }>()

const ERRORS: Record<number, string> = {
  404: 'Nobody with this email has signed in yet.',
  409: 'This person is already a member.',
}

const { addMember } = useBoards()
const email = ref('')
const error = ref('')
const sending = ref(false)

watch(open, (isOpen) => {
  if (!isOpen) return
  email.value = ''
  error.value = ''
})

async function submit() {
  const trimmed = email.value.trim()
  if (!trimmed || sending.value) return
  sending.value = true
  error.value = ''
  try {
    await addMember(props.boardId, trimmed)
    open.value = false
  }
  catch (failure) {
    const status = (failure as { statusCode?: number }).statusCode
    error.value = (status && ERRORS[status]) || 'Could not add this person. Please try again.'
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent :aria-describedby="undefined">
      <form class="grid gap-4" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>Add member to {{ boardName }}</DialogTitle>
        </DialogHeader>
        <div class="grid gap-2">
          <Input
            v-model="email"
            type="email"
            placeholder="name@example.com"
            aria-label="Email"
            :aria-invalid="error ? true : undefined"
            aria-describedby="add-member-error"
          />
          <p id="add-member-error" class="text-sm text-destructive" aria-live="polite">{{ error }}</p>
        </div>
        <DialogFooter>
          <DialogClose as-child>
            <Button type="button" variant="outline">Cancel</Button>
          </DialogClose>
          <Button type="submit" :disabled="!email.trim() || sending">Add</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
