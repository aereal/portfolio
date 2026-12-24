import type { JobAssignment, JobPosition, SkillTag } from "./model"

const skillHashPrefix = "#skill="

export const skillHash = (skillId: string): string =>
  `${skillHashPrefix}${skillId}`

export const isSkillHash = (hash: string): boolean =>
  hash.startsWith(skillHashPrefix)

export const parseSkillHash = (
  hash: string,
  knownIds: readonly string[]
): string | undefined => {
  if (!isSkillHash(hash)) {
    return undefined
  }
  const id = hash.slice(skillHashPrefix.length)
  return knownIds.includes(id) ? id : undefined
}

export const filterJobPositionsBySkill = (
  positions: readonly JobPosition[],
  skillId: string | undefined
): readonly JobPosition[] => {
  if (skillId === undefined) {
    return positions
  }
  const filterAssignment = (
    assignment: JobAssignment
  ): JobAssignment | undefined => {
    const activities = (assignment.activities ?? []).filter((entry) =>
      entry.skills?.some((skill) => skill.id === skillId)
    )
    return activities.length > 0 ? { ...assignment, activities } : undefined
  }
  return positions.flatMap((position) => {
    const assignments = (position.assignments ?? []).flatMap(
      (a) => filterAssignment(a) ?? []
    )
    return assignments.length > 0 ? [{ ...position, assignments }] : []
  })
}

export const taggedSkills = <S extends SkillTag>(
  positions: readonly JobPosition[],
  skills: readonly S[]
): S[] => {
  const tagged = new Set(
    positions.flatMap((position) =>
      (position.assignments ?? []).flatMap((assignment) =>
        (assignment.activities ?? []).flatMap((entry) =>
          (entry.skills ?? []).map((skill) => skill.id)
        )
      )
    )
  )
  return skills.filter((skill) => tagged.has(skill.id))
}
