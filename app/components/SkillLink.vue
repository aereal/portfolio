<script setup lang="ts">
import { skillHash } from "~~/src/skill-filter"

const { skillId = undefined } = defineProps<{ skillId?: string }>()

const selected = useSelectedSkill()
const current = computed(() => selected.value === skillId)
const to = computed(() => ({
  hash: skillId === undefined || current.value ? "" : skillHash(skillId),
}))
</script>

<template>
  <NuxtLink
    :to="to"
    :aria-current="current ? 'true' : 'false'"
    :class="[
      'inline-block rounded-full border border-link px-10 text-sm leading-[2] no-underline',
      current ? 'bg-link text-paper hover:text-paper' : '',
    ]"
    ><slot
  /></NuxtLink>
</template>
