<script setup lang="ts">
import type { Skill } from "~~/src/model"
import { skillHash } from "~~/src/skill-filter"

const { skill, hasRelatedActivities = false } = defineProps<{
  skill: Skill
  hasRelatedActivities?: boolean
}>()
const emit = defineEmits<{ showRelatedActivities: [skillId: string] }>()

const showRelatedActivities = (event: MouseEvent) => {
  if (!isPlainLeftClick(event)) {
    return
  }
  event.preventDefault()
  emit("showRelatedActivities", skill.id)
}

const navigateToInPageLink = (event: MouseEvent) => {
  if (!isPlainLeftClick(event) || !(event.target instanceof Element)) {
    return
  }
  const href = event.target.closest("a")?.getAttribute("href")
  if (href === undefined || href === null || !href.startsWith("#")) {
    return
  }
  event.preventDefault()
  void navigateTo({ hash: href })
}
</script>

<template>
  <Section>
    <Heading
      ><a v-if="skill.url" :href="skill.url">{{ skill.name }}</a
      ><template v-else>{{ skill.name }}</template></Heading
    >
    <div @click="navigateToInPageLink" v-html="skill.description" />
    <p v-if="hasRelatedActivities">
      <a
        :href="skillHash(skill.id)"
        :aria-label="`${skill.name} に関連する職務経験`"
        @click="showRelatedActivities"
        >関連する職務経験 →</a
      >
    </p>
  </Section>
</template>
