<script setup lang="ts">
const { marginTop = "mt-40" } = defineProps<{ marginTop?: string }>()
provideNextHeadingLevel()

const root = useTemplateRef("root")
defineExpose({
  scrollIntoView: () => root.value?.scrollIntoView(),
})
</script>

<template>
  <section ref="root" :class="`${marginTop} [&_p]:mt-15 [&_ul]:list-none`">
    <slot />
  </section>
</template>
