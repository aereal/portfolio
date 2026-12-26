<script setup lang="ts">
import type { JobEntry } from "~~/src/model"

const { jobEntry } = defineProps<{ jobEntry: JobEntry }>()

const jaFormatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "long",
})

const toMonth = (dateTime: string) => {
  const dt = new Date(Date.parse(dateTime))
  const month = dt.getMonth() + 1
  return {
    dateTime: `${dt.getFullYear()}-${month < 10 ? `0${month}` : month}`,
    label: jaFormatter.format(dt),
  }
}

const start = toMonth(jobEntry.startDate)
const finish = jobEntry.finishDate ? toMonth(jobEntry.finishDate) : undefined
</script>

<template>
  <Section :id="jobEntry.id" margin-top="mt-45">
    <Heading>{{ jobEntry.title }}</Heading>
    <div class="-mt-5 text-sm text-muted">
      <time :datetime="start.dateTime">{{ start.label }}</time>〜<time
        v-if="finish"
        :datetime="finish.dateTime"
        >{{ finish.label }}</time
      ><template v-else>現在</template>
    </div>
    <ul
      v-if="jobEntry.skills !== undefined && jobEntry.skills.length > 0"
      aria-label="スキル"
      class="mt-10 mb-0 flex list-none flex-wrap gap-8 pl-0"
    >
      <li v-for="skill in jobEntry.skills" :key="skill.id">
        <SkillLink :skill-id="skill.id">{{ skill.name }}</SkillLink>
      </li>
    </ul>
    <div v-if="jobEntry.body !== undefined" v-html="jobEntry.body" />
    <RelatedWorksList
      v-if="
        jobEntry.relatedWorks !== undefined && jobEntry.relatedWorks.length > 0
      "
      :related-works="jobEntry.relatedWorks"
    />
  </Section>
</template>
