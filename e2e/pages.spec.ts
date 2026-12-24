import { expect, Page, test } from "@playwright/test"

// Expectations live in e2e/__snapshots__/ as plain text so that they can be reviewed in diffs.
// Regenerate them with `pnpm e2e --update-snapshots` only when a content change is intended.

const headMetadata = (page: Page) =>
  page.evaluate(() => ({
    title: document.title,
    meta: Array.from(
      document.head.querySelectorAll<HTMLMetaElement>(
        "meta[property], meta[name]"
      )
    )
      .map((m) => ({
        key: m.getAttribute("property") ?? m.getAttribute("name"),
        content: m.content,
      }))
      .sort((a, b) => (a.key ?? "").localeCompare(b.key ?? "")),
  }))

const images = (page: Page) =>
  page.locator("img").evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).map((img) => ({
      alt: img.alt,
      loaded: img.complete && img.naturalWidth > 0,
    }))
  )

const toJSON = (value: unknown) => JSON.stringify(value, null, 2) + "\n"

const visit = async (page: Page, path: string) => {
  const res = await page.goto(path)
  // wait for client-side effects (e.g. data refetch after hydration) to settle
  await page.waitForLoadState("networkidle")
  return res
}

test.describe("/", () => {
  test("head", async ({ page }) => {
    await visit(page, "/")
    expect(toJSON(await headMetadata(page))).toMatchSnapshot("index.head.json")
  })

  test("body", async ({ page }) => {
    const res = await visit(page, "/")
    expect(res?.status()).toBe(200)
    await expect(page.locator("main")).toMatchAriaSnapshot({
      name: "index.main.aria.yml",
    })
  })

  test("images", async ({ page }) => {
    await visit(page, "/")
    expect(toJSON(await images(page))).toMatchSnapshot("index.images.json")
  })
})

test.describe("/resume", () => {
  test("head", async ({ page }) => {
    await visit(page, "/resume")
    expect(toJSON(await headMetadata(page))).toMatchSnapshot("resume.head.json")
  })

  test("body", async ({ page }) => {
    const res = await visit(page, "/resume")
    expect(res?.status()).toBe(200)
    await expect(page.locator("main")).toMatchAriaSnapshot({
      name: "resume.main.aria.yml",
    })
  })

  test("images", async ({ page }) => {
    await visit(page, "/resume")
    expect(toJSON(await images(page))).toMatchSnapshot("resume.images.json")
  })

  const jobExperienceSection = (page: Page) =>
    page.locator("main > section").filter({
      has: page.getByRole("heading", { name: "職務経験", exact: true }),
    })

  const filter = (page: Page) =>
    page.getByRole("navigation", { name: "スキルで絞り込む" })

  const filterStatus = (page: Page) =>
    jobExperienceSection(page).locator("[aria-live]")

  test("filtered by skill", async ({ page }) => {
    await visit(page, "/resume#skill=go")
    await expect(filterStatus(page)).toHaveText("Go に関連する職務経験 (1件)")
    await expect(jobExperienceSection(page)).toMatchAriaSnapshot({
      name: "resume-skill-go.section.aria.yml",
    })
  })

  test("toggles the skill filter", async ({ page }) => {
    await visit(page, "/resume")
    const go = filter(page).getByRole("link", { name: "Go", exact: true })
    await go.scrollIntoViewIfNeeded()
    const scrollY = await page.evaluate(() => window.scrollY)

    await go.click()
    await expect(page).toHaveURL("/resume#skill=go")
    await expect(go).toHaveAttribute("aria-current", "true")
    await expect(filterStatus(page)).toHaveText("Go に関連する職務経験 (1件)")
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)

    await go.click()
    await expect(page).toHaveURL("/resume")
    await expect(go).toHaveAttribute("aria-current", "false")
    await expect(filterStatus(page)).toHaveText("")
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
  })

  const tlsActivity = (page: Page) =>
    page.locator("#tls-certificate-provisioning")

  test("opens an activity anchor directly", async ({ page }) => {
    await visit(page, "/resume#tls-certificate-provisioning")
    await expect(tlsActivity(page)).toBeInViewport()
  })

  test("clears the skill filter to show the activity an anchor points to", async ({
    page,
  }) => {
    await visit(page, "/resume#skill=perl")
    await expect(filterStatus(page)).toHaveText("Perl に関連する職務経験 (1件)")
    await expect(tlsActivity(page)).toHaveCount(0)

    const skillsSection = page.locator("main > section").filter({
      has: page.getByRole("heading", { name: "スキル", exact: true }),
    })
    await skillsSection
      .getByRole("link", {
        name: "独自ドメインのTLS証明書自動プロビジョニングシステムの開発",
      })
      .first()
      .click()

    await expect(page).toHaveURL("/resume#tls-certificate-provisioning")
    await expect(filterStatus(page)).toHaveText("")
    await expect(tlsActivity(page)).toBeInViewport()
  })

  const skillSection = (page: Page, name: string) =>
    page
      .locator("main > section")
      .filter({
        has: page.getByRole("heading", { name: "スキル", exact: true }),
      })
      .locator("section")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })

  test("shows the activities related to a skill from its section", async ({
    page,
  }) => {
    await visit(page, "/resume")
    await expect(
      skillSection(page, "OpenTelemetry").getByRole("link", {
        name: /関連する職務経験/,
      })
    ).toHaveCount(0)

    const related = skillSection(page, "Go").getByRole("link", {
      name: "Go に関連する職務経験",
    })
    await expect(related).toHaveText("関連する職務経験 →")
    await expect(related).toHaveAttribute("href", "#skill=go")

    await related.click()
    await expect(page).toHaveURL("/resume#skill=go")
    await expect(filterStatus(page)).toHaveText("Go に関連する職務経験 (1件)")
    await expect(
      page.getByRole("heading", { name: "職務経験", exact: true })
    ).toBeInViewport()
  })

  test("ignores an unknown skill", async ({ page }) => {
    await visit(page, "/resume#skill=no-such-skill")
    await expect(filterStatus(page)).toHaveText("")
    await expect(
      filter(page).getByRole("link", { name: "すべて" })
    ).toHaveAttribute("aria-current", "true")
  })
})

test.describe("not found", () => {
  test("body", async ({ page }) => {
    const res = await visit(page, "/no-such-page")
    expect(res?.status()).toBe(404)
    await expect(page.locator("main")).toMatchAriaSnapshot({
      name: "404.main.aria.yml",
    })
  })
})
