import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@/config/constants";
import messages from "../../messages/en.json";
import { getE2EEnv } from "./support/env";
import {
  NO_NOTE_SKIP_REASON,
  listNotePaths,
  resolveNotePath,
} from "./support/note-target";

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectNoSeriousA11yViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter(({ impact }) => impact === "serious" || impact === "critical")
      .map(({ id, nodes }) => `${id} (${nodes.length})`),
  ).toEqual([]);
}

test.describe("smoke", () => {
  test("health endpoint reports ok", async ({ request }) => {
    const response = await request.get(ROUTES.apiHealth);
    expect(
      response.status(),
      "Staging may be Vercel-protected: set VERCEL_AUTOMATION_BYPASS_SECRET",
    ).toBe(200);
    expect((await response.json()).status).toBe("ok");
  });

  test("robots.txt disallows admin and links the sitemap", async ({ request }) => {
    const response = await request.get(ROUTES.robots);
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`Disallow: ${ROUTES.admin}`);
    expect(body).toMatch(
      new RegExp(`^Sitemap: .*${ROUTES.sitemap.replace(".", "\\.")}$`, "m"),
    );
  });

  test("sitemap.xml lists at least one url", async ({ request }) => {
    const response = await request.get(ROUTES.sitemap);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");
    const body = await response.text();
    expect(body).toContain("<urlset");
    expect(body.match(/<loc>/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  });

  test("library renders search and notes list without errors", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const response = await page.goto(ROUTES.home);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("searchbox", { name: messages.Library.searchAria }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: messages.Library.notesListAria }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousA11yViolations(page);
    expect(errors).toEqual([]);
  });

  test("library shows a note card in the first viewport and / focuses search", async ({
    page,
  }) => {
    await page.goto(ROUTES.home);
    const list = page.getByRole("region", {
      name: messages.Library.notesListAria,
    });
    await expect(list).toBeVisible();
    const firstCard = list.getByRole("link").first();
    test.skip(
      (await firstCard.count()) === 0,
      "No published notes to render a card",
    );
    await expect(firstCard).toBeInViewport();

    const search = page.getByRole("searchbox", {
      name: messages.Library.searchAria,
    });
    await expect(async () => {
      await page.keyboard.press("/");
      await expect(search).toBeFocused({ timeout: 500 });
    }).toPass();
  });

  test("login page has no serious accessibility violations", async ({
    page,
  }) => {
    await page.goto(ROUTES.login);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });

  test("admin redirects unauthenticated visitors to login", async ({
    page,
    request,
  }) => {
    const raw = await request.get(ROUTES.admin, { maxRedirects: 0 });
    expect(raw.status()).toBe(307);
    expect(raw.headers()["location"]).toMatch(
      new RegExp(`${ROUTES.login}(\\?.*)?$`),
    );

    await page.goto(ROUTES.admin);
    await expect(page).toHaveURL(new RegExp(`${ROUTES.login}(\\?.*)?$`));
  });

  test.describe("hidden admin trigger", () => {
    const { adminTrigger } = getE2EEnv();

    async function submitSearch(page: Page, value: string) {
      await page.goto(ROUTES.home);
      const search = page.getByRole("searchbox", {
        name: messages.Library.searchAria,
      });
      await search.fill(value);
      const actionResponse = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.request().headers()["next-action"] !== undefined,
      );
      await search.press("Enter");
      await actionResponse;
      return search;
    }

    test("stays hidden for a wrong secret", async ({ page }) => {
      await submitSearch(page, `e2e-wrong-${Date.now()}`);
      await expect(
        page.getByRole("region", { name: messages.Library.adminUnlockedAria }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: messages.Common.adminDashboard }),
      ).toHaveCount(0);
    });

    test("reveals the admin link for the correct secret", async ({ page }) => {
      test.skip(
        !adminTrigger,
        "Set E2E_ADMIN_TRIGGER to the target's ADMIN_ENTRY_SECRET to verify the reveal",
      );
      const search = await submitSearch(page, adminTrigger ?? "");
      const region = page.getByRole("region", {
        name: messages.Library.adminUnlockedAria,
      });
      await expect(region).toBeVisible();
      await expect(
        region.getByRole("link", { name: messages.Common.adminDashboard }),
      ).toHaveAttribute("href", ROUTES.admin);
      await expect(search).toHaveValue("");
    });
  });

  test("published note renders its blocks without errors", async ({
    page,
    request,
  }) => {
    const notePath = await resolveNotePath(request);
    test.skip(!notePath, NO_NOTE_SKIP_REASON);

    const errors = collectErrors(page);
    const response = await page.goto(notePath ?? ROUTES.notes);
    expect(response?.status()).toBe(200);
    await expect(page.locator("article h1")).toBeVisible();
    expect(
      await page.locator("article [data-block-type]").count(),
    ).toBeGreaterThanOrEqual(1);
    await expect(
      page.getByRole("note").filter({ hasText: messages.Blocks.unknownBlock }),
    ).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousA11yViolations(page);
    expect(errors).toEqual([]);
  });

  test("reader next card moves to the following note in the series", async ({
    page,
    request,
  }) => {
    const paths = await listNotePaths(request);
    test.skip(paths.length === 0, NO_NOTE_SKIP_REASON);

    const nextCard = page.getByRole("navigation", {
      name: messages.NoteReader.seriesNavAria,
    }).locator('a[rel="next"]');
    let found = false;
    for (const path of paths) {
      await page.goto(path);
      if ((await nextCard.count()) > 0) {
        found = true;
        break;
      }
    }
    test.skip(!found, "No published note has a next note in its series");

    const currentTitle = await page.locator("article h1").innerText();
    await nextCard.click();
    await expect(page.locator("article h1")).not.toHaveText(currentTitle);
    await expect(page).toHaveURL(new RegExp(`${ROUTES.notes}/[^/]+$`));
  });
  test("mobile diagrams stack without overflow and keep labels readable", async ({
    page,
    request,
  }) => {
    const paths = await listNotePaths(request);
    test.skip(paths.length === 0, NO_NOTE_SKIP_REASON);
    await page.setViewportSize({ width: 375, height: 812 });

    const expand = page.getByRole("button", { name: /^Expand diagram/ });
    let found = false;
    for (const path of paths) {
      await page.goto(path);
      if ((await expand.count()) > 0) {
        found = true;
        break;
      }
    }
    test.skip(!found, "No published note has a diagram");

    await expectNoHorizontalOverflow(page);
    const smallest = await expand.first().evaluate((button) =>
      Math.min(
        ...[...button.querySelectorAll("text")].map((text) => {
          const ctm = text.getScreenCTM();
          const size = parseFloat(getComputedStyle(text).fontSize);
          return ctm ? size * ctm.a : size;
        }),
      ),
    );
    expect(smallest).toBeGreaterThanOrEqual(14);

    await expand.first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(expand.first()).toBeFocused();
  });

  test("public routes show skeleton fallbacks before data resolves", async ({
    page,
  }) => {
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.has("_rsc") && !url.pathname.startsWith("/_next")) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
      await route.continue();
    });

    await page.goto(ROUTES.home, { waitUntil: "networkidle" });

    const noteLink = page.locator(`a[href^="${ROUTES.notes}/"]`).first();
    const folderLink = page.locator(`a[href^="${ROUTES.folders}/"]`).first();
    test.skip(
      (await noteLink.count()) === 0 && (await folderLink.count()) === 0,
      NO_NOTE_SKIP_REASON,
    );

    if ((await folderLink.count()) > 0) {
      await folderLink.click();
      const folderSkeleton = page
        .getByRole("status")
        .filter({ hasText: messages.Folders.loading });
      await expect(folderSkeleton).toBeVisible();
      await expect(folderSkeleton).toBeHidden({ timeout: 10_000 });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      await page.goto(ROUTES.home, { waitUntil: "networkidle" });
    }

    if ((await noteLink.count()) > 0) {
      await noteLink.click();
      const noteSkeleton = page
        .getByRole("status")
        .filter({ hasText: messages.NoteReader.loading });
      await expect(noteSkeleton).toBeVisible();
      await expect(noteSkeleton).toBeHidden({ timeout: 10_000 });
      await expect(page.locator("article h1")).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const libraryLink = page.locator(`a[href="${ROUTES.home}"]`).first();
      if ((await libraryLink.count()) > 0) {
        await libraryLink.click();
        const librarySkeleton = page
          .getByRole("status")
          .filter({ hasText: messages.Library.loading });
        await expect(librarySkeleton).toBeVisible();
        await expect(librarySkeleton).toBeHidden({ timeout: 10_000 });
        await expect(
          page.getByRole("searchbox", { name: messages.Library.searchAria }),
        ).toBeVisible();
      }
    }
  });
});
