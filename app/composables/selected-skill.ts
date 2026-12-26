import type { InjectionKey, Ref } from "vue"

const selectedSkillKey: InjectionKey<Readonly<Ref<string | undefined>>> =
  Symbol("selected-skill")

export const provideSelectedSkill = (
  selected: Readonly<Ref<string | undefined>>
): void => {
  provide(selectedSkillKey, selected)
}

export const useSelectedSkill = (): Readonly<Ref<string | undefined>> =>
  inject(selectedSkillKey, ref(undefined))
