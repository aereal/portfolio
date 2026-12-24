import type { RouterConfig } from "nuxt/schema"
import { isSkillHash } from "~~/src/skill-filter"

export default {
  // Nuxt still customizes scrolling only through scrollBehavior; the suggested replacement is vue-router/experimental, which Nuxt does not wire up.
  // oxlint-disable-next-line typescript/no-deprecated
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash !== "" && !isSkillHash(to.hash)) {
      return { el: to.hash }
    }
    if (to.path === from.path || from.matched.length === 0) {
      return false
    }
    return { top: 0 }
  },
} satisfies RouterConfig
