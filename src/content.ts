import { readFileSync } from "node:fs"
import { join } from "node:path"
import { parse } from "yaml"
import type {
  Blog,
  JobAssignment,
  JobEntry,
  JobPosition,
  Profile,
  Site,
  Skill,
  SkillTag,
  SocialAccount,
  Work,
} from "./model"

export interface WholeContent {
  readonly works: Work[]
  readonly blogs: Blog[]
  readonly socialAccounts: SocialAccount[]
  readonly site: Site
  readonly jobPositions: JobPosition[]
  readonly skills: Skill[]
  readonly profile: Profile
}

/** Raw YAML documents, keyed by the file they come from. */
export interface RawContent {
  readonly works: unknown
  readonly blogs: unknown
  readonly socialAccounts: unknown
  readonly site: unknown
  readonly jobPositions: unknown
  readonly skills: unknown
  readonly profile: unknown
}

const defaultDataDir = join(process.cwd(), "src", "data")

export const loadContent = (dataDir = defaultDataDir): WholeContent => {
  const load = (name: string): unknown =>
    parse(readFileSync(join(dataDir, name), "utf8"))
  return buildContent({
    works: load("works.yaml"),
    blogs: load("blogs.yaml"),
    socialAccounts: load("social-accounts.yaml"),
    site: load("site.yaml"),
    jobPositions: load("job-positions.yaml"),
    skills: load("skills.yaml"),
    profile: load("profile.yaml"),
  })
}

export const buildContent = (raw: RawContent): WholeContent => {
  const works = array(raw.works, "works", toWork).sort(
    (a, b) => Date.parse(b.performedDate) - Date.parse(a.performedDate)
  )
  const worksByUrl = new Map(works.map((w) => [w.url, w]))
  const resolveWork = (v: unknown, path: string): Work => {
    const url = expectString(v, path)
    const work = worksByUrl.get(url)
    if (work === undefined) {
      throw new ContentError(path, `no work found in works.yaml for ${url}`)
    }
    return work
  }
  const skills = array(raw.skills, "skills", toSkill)
  const skillsById = new Map<string, Skill>()
  skills.forEach((s, i) => {
    if (skillsById.has(s.id)) {
      throw new ContentError(`skills[${i}].id`, `duplicated skill id ${s.id}`)
    }
    skillsById.set(s.id, s)
  })
  const resolveSkill = (v: unknown, path: string): SkillTag => {
    const id = expectString(v, path)
    const skill = skillsById.get(id)
    if (skill === undefined) {
      throw new ContentError(path, `no skill found in skills.yaml for ${id}`)
    }
    return { id: skill.id, name: skill.name }
  }

  const activityIds = new Set<string>()
  const toActivityId = (v: unknown, path: string): string => {
    const id = expectSlug(v, path)
    if (activityIds.has(id)) {
      throw new ContentError(path, `duplicated activity id ${id}`)
    }
    activityIds.add(id)
    return id
  }

  const toJobEntry = (v: unknown, path: string): JobEntry => {
    const o = object(v, path)
    return {
      id: field(o, "id", path, toActivityId),
      title: field(o, "title", path, expectString),
      startDate: field(o, "startDate", path, expectDate),
      ...optional(o, "finishDate", path, expectDate),
      ...optional(o, "body", path, expectString),
      ...optional(o, "relatedWorks", path, (x, p) => array(x, p, resolveWork)),
      ...optional(o, "skills", path, (x, p) => array(x, p, resolveSkill)),
    }
  }
  const toJobAssignment = (v: unknown, path: string): JobAssignment => {
    const o = object(v, path)
    return {
      name: field(o, "name", path, expectString),
      description: field(o, "description", path, expectString),
      ...optional(o, "activities", path, (x, p) => array(x, p, toJobEntry)),
    }
  }
  const toJobPosition = (v: unknown, path: string): JobPosition => {
    const o = object(v, path)
    return {
      name: field(o, "name", path, expectString),
      ...optional(o, "assignments", path, (x, p) =>
        array(x, p, toJobAssignment)
      ),
    }
  }

  const jobPositions = array(raw.jobPositions, "jobPositions", toJobPosition)
  skills.forEach((skill, i) => {
    for (const [, id = ""] of skill.description.matchAll(/href="#([^"]*)"/g)) {
      if (!activityIds.has(id)) {
        throw new ContentError(
          `skills[${i}].description`,
          `no activity found for #${id}`
        )
      }
    }
  })

  return {
    works,
    blogs: array(raw.blogs, "blogs", toBlog),
    socialAccounts: array(
      raw.socialAccounts,
      "socialAccounts",
      toSocialAccount
    ),
    site: toSite(raw.site, "site"),
    jobPositions,
    skills,
    profile: toProfile(raw.profile, "profile"),
  }
}

const toWork = (v: unknown, path: string): Work => {
  const o = object(v, path)
  return {
    name: field(o, "name", path, expectString),
    url: field(o, "url", path, expectString),
    eventName: field(o, "eventName", path, expectString),
    ...optional(o, "eventUrl", path, expectString),
    performedDate: field(o, "performedDate", path, expectDate),
    performedAt: field(o, "performedAt", path, (x, p) => {
      const loc = object(x, p)
      return {
        lat: field(loc, "lat", p, expectNumber),
        lon: field(loc, "lon", p, expectNumber),
      }
    }),
  }
}

const toSkill = (v: unknown, path: string): Skill => {
  const o = object(v, path)
  return {
    id: field(o, "id", path, expectSlug),
    name: field(o, "name", path, expectString),
    ...optional(o, "url", path, expectString),
    description: field(o, "description", path, expectString),
  }
}

const toBlog = (v: unknown, path: string): Blog => {
  const o = object(v, path)
  return {
    title: field(o, "title", path, expectString),
    url: field(o, "url", path, expectString),
    summary: field(o, "summary", path, expectString),
  }
}

const toSocialAccount = (v: unknown, path: string): SocialAccount => {
  const o = object(v, path)
  return {
    service: field(o, "service", path, expectString),
    url: field(o, "url", path, expectString),
    alternativeText: field(o, "alternativeText", path, expectString),
    color: field(o, "color", path, expectString),
  }
}

const toSite = (v: unknown, path: string): Site => {
  const o = object(v, path)
  return {
    title: field(o, "title", path, expectString),
    description: field(o, "description", path, expectString),
    facebookAppId: field(o, "facebookAppId", path, expectString),
    facebookAppPublisher: field(o, "facebookAppPublisher", path, expectString),
    twitterCardType: field(o, "twitterCardType", path, expectString),
    twitterCardOwner: field(o, "twitterCardOwner", path, expectString),
  }
}

const toProfile = (v: unknown, path: string): Profile => {
  const o = object(v, path)
  return {
    profileImage: field(o, "profileImage", path, (x, p) => {
      const img = object(x, p)
      return {
        url: field(img, "url", p, expectString),
        title: field(img, "title", p, expectString),
      }
    }),
  }
}

// --- validation helpers ---

export class ContentError extends Error {
  constructor(path: string, message: string) {
    super(`${path}: ${message}`)
    this.name = "ContentError"
  }
}

type Decoder<T> = (v: unknown, path: string) => T

const object = (v: unknown, path: string): Record<string, unknown> => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    throw new ContentError(path, "expected a mapping")
  }
  return v as Record<string, unknown>
}

const array = <T>(v: unknown, path: string, decode: Decoder<T>): T[] => {
  if (!Array.isArray(v)) {
    throw new ContentError(path, "expected a sequence")
  }
  return v.map((x, i) => decode(x, `${path}[${i}]`))
}

const field = <T>(
  o: Record<string, unknown>,
  key: string,
  path: string,
  decode: Decoder<T>
): T => {
  if (o[key] === undefined || o[key] === null) {
    throw new ContentError(`${path}.${key}`, "is required")
  }
  return decode(o[key], `${path}.${key}`)
}

// Omits the key entirely when absent, since Next.js props cannot contain `undefined`.
const optional = <K extends string, T>(
  o: Record<string, unknown>,
  key: K,
  path: string,
  decode: Decoder<T>
): { [P in K]?: T } =>
  o[key] === undefined || o[key] === null
    ? {}
    : ({ [key]: decode(o[key], `${path}.${key}`) } as { [P in K]: T })

const expectString = (v: unknown, path: string): string => {
  if (typeof v !== "string") {
    throw new ContentError(path, "expected a string")
  }
  return v
}

const expectNumber = (v: unknown, path: string): number => {
  if (typeof v !== "number") {
    throw new ContentError(path, "expected a number")
  }
  return v
}

const expectSlug = (v: unknown, path: string): string => {
  const s = expectString(v, path)
  if (!/^[a-z0-9-]+$/.test(s)) {
    throw new ContentError(path, `expected [a-z0-9-]+ but got ${s}`)
  }
  return s
}

const expectDate = (v: unknown, path: string): string => {
  const s = expectString(v, path)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw new ContentError(path, `expected a date (YYYY-MM-DD) but got ${s}`)
  }
  return s
}
