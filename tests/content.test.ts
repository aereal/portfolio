import { describe, expect, it } from "vitest"
import {
  buildContent,
  ContentError,
  loadContent,
  RawContent,
} from "../src/content"

const work = (name: string, performedDate: string) => ({
  name,
  url: `https://example.com/${name}`,
  eventName: `event of ${name}`,
  performedDate,
  performedAt: { lat: 0, lon: 0 },
})

const base: RawContent = {
  works: [],
  blogs: [],
  socialAccounts: [],
  site: {
    title: "t",
    description: "d",
    facebookAppId: "1",
    facebookAppPublisher: "p",
    twitterCardType: "summary",
    twitterCardOwner: "@o",
  },
  jobPositions: [],
  skills: [],
  profile: { profileImage: { url: "/images/p.jpg", title: "p" } },
}

describe("buildContent", () => {
  it("sorts works by performedDate in descending order", () => {
    const { works } = buildContent({
      ...base,
      works: [work("old", "2020-02-03"), work("new", "2020-02-10")],
    })
    expect(works.map((w) => w.name)).toEqual(["new", "old"])
  })

  it("resolves relatedWorks by url", () => {
    const { jobPositions } = buildContent({
      ...base,
      works: [work("a", "2020-01-01")],
      jobPositions: [
        {
          name: "position",
          assignments: [
            {
              name: "assignment",
              description: "<p>desc</p>",
              activities: [
                {
                  id: "entry",
                  title: "entry",
                  startDate: "2019-01-01",
                  relatedWorks: ["https://example.com/a"],
                },
              ],
            },
          ],
        },
      ],
    })
    const entry = jobPositions[0].assignments![0].activities![0]
    expect(entry.relatedWorks).toEqual([work("a", "2020-01-01")])
    // absent optional fields must be omitted, not undefined (Next.js props restriction)
    expect(Object.keys(entry)).toEqual([
      "id",
      "title",
      "startDate",
      "relatedWorks",
    ])
  })

  it("rejects relatedWorks referring to an unknown work", () => {
    expect(() =>
      buildContent({
        ...base,
        jobPositions: [
          {
            name: "position",
            assignments: [
              {
                name: "assignment",
                description: "",
                activities: [
                  {
                    id: "entry",
                    title: "entry",
                    startDate: "2019-01-01",
                    relatedWorks: ["https://example.com/missing"],
                  },
                ],
              },
            ],
          },
        ],
      })
    ).toThrow(
      "jobPositions[0].assignments[0].activities[0].relatedWorks[0]: no work found"
    )
  })

  it("rejects a missing required field with its path", () => {
    expect(() =>
      buildContent({ ...base, blogs: [{ title: "t", url: "u" }] })
    ).toThrow(new ContentError("blogs[0].summary", "is required"))
  })

  it("rejects a malformed date", () => {
    expect(() =>
      buildContent({ ...base, works: [work("a", "2020/01/01")] })
    ).toThrow("works[0].performedDate: expected a date")
  })
})

const skill = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `name of ${id}`,
  description: `<p>${id}</p>`,
  ...extra,
})

const positionWithEntries = (...entries: Array<Record<string, unknown>>) => [
  {
    name: "position",
    assignments: [
      {
        name: "assignment",
        description: "",
        activities: entries.map((entry) => ({
          id: "entry",
          title: "entry",
          startDate: "2019-01-01",
          ...entry,
        })),
      },
    ],
  },
]

describe("buildContent skills", () => {
  it("loads skills in the given order", () => {
    const { skills } = buildContent({
      ...base,
      skills: [skill("go", { url: "https://go.dev/" }), skill("perl")],
    })
    expect(skills).toEqual([
      skill("go", { url: "https://go.dev/" }),
      skill("perl"),
    ])
    expect(Object.keys(skills[1])).toEqual(["id", "name", "description"])
  })

  it("resolves skills of a job entry to tags", () => {
    const { jobPositions } = buildContent({
      ...base,
      skills: [skill("go"), skill("aws")],
      jobPositions: positionWithEntries({ skills: ["aws", "go"] }),
    })
    const entry = jobPositions[0].assignments![0].activities![0]
    expect(entry.skills).toEqual([
      { id: "aws", name: "name of aws" },
      { id: "go", name: "name of go" },
    ])
  })

  it("rejects skills referring to an unknown skill", () => {
    expect(() =>
      buildContent({
        ...base,
        skills: [skill("go")],
        jobPositions: positionWithEntries({ skills: ["rust"] }),
      })
    ).toThrow(
      "jobPositions[0].assignments[0].activities[0].skills[0]: no skill found"
    )
  })

  it("rejects duplicated skill ids", () => {
    expect(() =>
      buildContent({ ...base, skills: [skill("go"), skill("go")] })
    ).toThrow("skills[1].id: duplicated skill id go")
  })

  it("rejects a skill id not usable in URLs", () => {
    expect(() => buildContent({ ...base, skills: [skill("Go Lang")] })).toThrow(
      "skills[0].id: expected"
    )
  })
})

describe("buildContent activity anchors", () => {
  it("rejects an activity id not usable as an anchor", () => {
    expect(() =>
      buildContent({
        ...base,
        jobPositions: positionWithEntries({ id: "TLS Cert" }),
      })
    ).toThrow("jobPositions[0].assignments[0].activities[0].id: expected")
  })

  it("rejects duplicated activity ids", () => {
    expect(() =>
      buildContent({
        ...base,
        jobPositions: positionWithEntries({ id: "a" }, { id: "a" }),
      })
    ).toThrow(
      "jobPositions[0].assignments[0].activities[1].id: duplicated activity id a"
    )
  })

  it("accepts in-page links in skill descriptions to existing activities", () => {
    const { skills } = buildContent({
      ...base,
      skills: [skill("go", { description: '<p><a href="#tls">TLS</a></p>' })],
      jobPositions: positionWithEntries({ id: "tls" }),
    })
    expect(skills[0].description).toBe('<p><a href="#tls">TLS</a></p>')
  })

  it("rejects in-page links in skill descriptions to unknown activities", () => {
    expect(() =>
      buildContent({
        ...base,
        skills: [
          skill("go", {
            description: '<a href="#tls">TLS</a><a href="#missing">x</a>',
          }),
        ],
        jobPositions: positionWithEntries({ id: "tls" }),
      })
    ).toThrow("skills[0].description: no activity found for #missing")
  })
})

describe("loadContent", () => {
  it("loads the content files in src/data", () => {
    const content = loadContent()
    expect(content.works.length).toBeGreaterThan(0)
    expect(content.jobPositions.length).toBeGreaterThan(0)
    expect(content.skills.length).toBeGreaterThan(0)
  })
})
