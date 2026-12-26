<script setup lang="ts">
import type { SkillTag } from "~~/src/model"

defineProps<{ skills: readonly SkillTag[] }>()
</script>

<template>
  <nav aria-label="スキルで絞り込む">
    <ul class="m-0 flex list-none flex-wrap gap-8 pl-0">
      <li><SkillLink>すべて</SkillLink></li>
      <li v-for="skill in skills" :key="skill.id">
        <SkillLink :skill-id="skill.id">{{ skill.name }}</SkillLink>
      </li>
    </ul>
  </nav>
</template>
