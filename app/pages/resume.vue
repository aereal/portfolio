<script setup lang="ts">
import {
  filterJobPositionsBySkill,
  parseSkillHash,
  skillHash,
  taggedSkills,
} from "~~/src/skill-filter"

const { data } = await useFetch("/api/content", {
  pick: ["jobPositions", "profile", "skills"],
})
if (!data.value) {
  throw createError({
    statusCode: 500,
    statusMessage: "failed to load content",
  })
}
const { jobPositions, profile, skills } = data.value

const filterableSkills = taggedSkills(jobPositions, skills)
const filterableSkillIds = filterableSkills.map((skill) => skill.id)

const route = useRoute()
const hydrated = ref(false)
onMounted(() => {
  hydrated.value = true
})
const selectedSkill = computed(() =>
  hydrated.value ? parseSkillHash(route.hash, filterableSkillIds) : undefined
)
provideSelectedSkill(selectedSkill)

const visiblePositions = computed(() =>
  filterJobPositionsBySkill(jobPositions, selectedSkill.value)
)
const filterStatus = computed(() => {
  const skill = filterableSkills.find((s) => s.id === selectedSkill.value)
  if (skill === undefined) {
    return ""
  }
  const count = visiblePositions.value
    .flatMap((p) => p.assignments ?? [])
    .flatMap((a) => a.activities ?? []).length
  return `${skill.name} に関連する職務経験 (${count}件)`
})

const jobExperience = useTemplateRef("jobExperience")
const showRelatedActivities = async (skillId: string) => {
  await navigateTo({ hash: skillHash(skillId) })
  await nextTick()
  jobExperience.value?.scrollIntoView()
}

useHead({ title: "Resume - aereal" })
</script>

<template>
  <Layout>
    <WholeContainer>
      <Heading>職務経歴</Heading>
      <Profile :profile="profile" />
      <Section>
        <Heading>略歴</Heading>
        <List>
          <ListItem
            ><time datetime="2011-04">2011年4月</time> 追手門学院大学
            心理学部心理学科 入学</ListItem
          >
          <ListItem
            ><time datetime="2012-03">2012年3月</time>
            <a href="https://hatenacorp.jp/">株式会社はてな</a
            >にアルバイトとして入社</ListItem
          >
          <ListItem
            ><time datetime="2012-04">2012年4月</time> 同大学 中退</ListItem
          >
          <ListItem
            ><time datetime="2012-09">2012年9月</time> 株式会社はてな
            に正社員として入社</ListItem
          >
          <ListItem
            ><time datetime="2020-08">2020年8月</time> 同社を退職。
            フリーランスとして独立、<a href="https://corp.classi.jp"
              >Classi株式会社</a
            >に参画</ListItem
          >
          <ListItem
            ><time datetime="2021-04">2021年4月</time>
            Classi株式会社に正社員として入社</ListItem
          >
        </List>
      </Section>
      <Section ref="jobExperience">
        <Heading>職務経験</Heading>
        <SkillFilter :skills="filterableSkills" />
        <p aria-live="polite" class="text-sm text-muted">{{ filterStatus }}</p>
        <JobPosition
          v-for="jobPosition in visiblePositions"
          :key="jobPosition.name"
          :job-position="jobPosition"
        />
      </Section>
      <Section>
        <Heading>スキル</Heading>
        <SkillSection
          v-for="skill in skills"
          :key="skill.id"
          :skill="skill"
          :has-related-activities="filterableSkillIds.includes(skill.id)"
          @show-related-activities="showRelatedActivities"
        />
      </Section>
      <Section>
        <Heading>賞罰</Heading>
        <List>
          <ListItem
            ><time datetime="2018-12">2018年12月</time
            ><a href="https://diary2.mirakui.com/entry/2018/12/31/211047"
              >mirakui版ツイートオブザイヤー2018</a
            >受賞</ListItem
          >
        </List>
      </Section>
    </WholeContainer>
  </Layout>
</template>
