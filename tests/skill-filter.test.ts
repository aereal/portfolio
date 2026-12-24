import { describe, expect, it } from "vitest"
import type { JobEntry, JobPosition } from "../src/model"
import {
  filterJobPositionsBySkill,
  isSkillHash,
  parseSkillHash,
  skillHash,
  taggedSkills,
} from "../src/skill-filter"

const entry = (title: string, skillIds: string[] = []): JobEntry => ({
  id: title,
  title,
  startDate: "2020-01-01",
  ...(skillIds.length > 0
    ? { skills: skillIds.map((id) => ({ id, name: id })) }
    : {}),
})

const positions: JobPosition[] = [
  {
    name: "manager",
    assignments: [{ name: "no activities", description: "" }],
  },
  {
    name: "engineer",
    assignments: [
      {
        name: "team a",
        description: "",
        activities: [
          entry("a-go", ["go", "aws"]),
          entry("a-perl", ["perl"]),
          entry("a-none"),
        ],
      },
      {
        name: "team b",
        description: "",
        activities: [entry("b-ts", ["typescript"])],
      },
    ],
  },
  { name: "no assignments" },
]

const titles = (ps: readonly JobPosition[]) =>
  ps.map((p) => ({
    name: p.name,
    assignments: (p.assignments ?? []).map((a) => ({
      name: a.name,
      activities: (a.activities ?? []).map((e) => e.title),
    })),
  }))

describe("filterJobPositionsBySkill", () => {
  it("returns the positions as they are without a skill", () => {
    expect(filterJobPositionsBySkill(positions, undefined)).toBe(positions)
  })

  it("keeps only the activities tagged with the skill", () => {
    expect(titles(filterJobPositionsBySkill(positions, "go"))).toEqual([
      {
        name: "engineer",
        assignments: [{ name: "team a", activities: ["a-go"] }],
      },
    ])
  })

  it("drops assignments and positions left without activities", () => {
    expect(titles(filterJobPositionsBySkill(positions, "typescript"))).toEqual([
      {
        name: "engineer",
        assignments: [{ name: "team b", activities: ["b-ts"] }],
      },
    ])
  })

  it("returns nothing when no activity is tagged with the skill", () => {
    expect(filterJobPositionsBySkill(positions, "opentelemetry")).toEqual([])
  })

  it("does not modify the given positions", () => {
    const before = structuredClone(positions)
    filterJobPositionsBySkill(positions, "go")
    expect(positions).toEqual(before)
  })
})

describe("parseSkillHash", () => {
  const known = ["go", "aws"]

  it("returns a known skill id", () => {
    expect(parseSkillHash("#skill=go", known)).toBe("go")
  })

  it.each([
    ["no hash", ""],
    ["a bare hash", "#"],
    ["an empty skill", "#skill="],
    ["an unknown skill", "#skill=rust"],
    ["an activity anchor", "#tls-certificate-provisioning"],
    ["a skill id without the key", "#go"],
    ["a missing leading hash", "skill=go"],
    ["trailing characters", "#skill=go&x=1"],
  ])("returns undefined for %s", (_, hash) => {
    expect(parseSkillHash(hash, known)).toBeUndefined()
  })
})

describe("isSkillHash", () => {
  it.each([
    ["#skill=go", true],
    ["#skill=unknown", true],
    ["#tls-certificate-provisioning", false],
    ["", false],
  ])("%s -> %s", (hash, expected) => {
    expect(isSkillHash(hash)).toBe(expected)
  })
})

describe("skillHash", () => {
  it("builds a hash that parseSkillHash reads back", () => {
    expect(skillHash("go")).toBe("#skill=go")
    expect(parseSkillHash(skillHash("aws"), ["aws"])).toBe("aws")
  })
})

describe("taggedSkills", () => {
  const skill = (id: string) => ({ id, name: `name of ${id}` })

  it("returns skills tagged to any activity, in the order of skills", () => {
    expect(
      taggedSkills(positions, [
        skill("perl"),
        skill("opentelemetry"),
        skill("typescript"),
        skill("go"),
      ])
    ).toEqual([skill("perl"), skill("typescript"), skill("go")])
  })

  it("returns nothing without positions", () => {
    expect(taggedSkills([], [skill("go")])).toEqual([])
  })
})
