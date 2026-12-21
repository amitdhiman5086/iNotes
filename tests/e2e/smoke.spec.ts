import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@/config/constants";
import messages from "../../messages/en.json";
import { getE2EEnv } from "./support/env";
import { NO_NOTE_SKIP_REASON, resolveNotePath } from "./support/note-target";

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

  test("login page has no serious accessibility violations", async ({
    page,
  }) => {
    await page.goto(ROUTES.login);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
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

  test("studio inserts a heading via slash menu without errors", async ({
    page,
  }) => {
    const { ownerEmail, ownerPassword } = getE2EEnv();
    test.skip(
      !ownerEmail || !ownerPassword,
      "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to verify authenticated studio flows",
    );

    const errors = collectErrors(page);
    await page.goto(ROUTES.login);
    await page.getByLabel(messages.Login.emailLabel).fill(ownerEmail ?? "");
    await page
      .getByLabel(messages.Login.passwordLabel)
      .fill(ownerPassword ?? "");
    await page
      .getByRole("button", { name: messages.Login.submit })
      .click();
    await page.waitForURL(new RegExp(`${ROUTES.admin}(\\?.*)?$`));

    await page.goto(ROUTES.adminNew);
    await page
      .getByLabel(messages.Studio.titleLabel)
      .fill(`Slash Smoke ${Date.now()}`);
    await page
      .getByRole("button", { name: messages.Studio.createAction })
      .click();
    await page.waitForURL(new RegExp(`${ROUTES.adminNotes}/.+`));

    const slashInput = page.getByLabel(messages.Studio.slashPrompt);
    await slashInput.fill("/");
    await page
      .getByRole("option", { name: messages.Studio.slashHeading })
      .click();

    await expect(
      page.getByLabel(messages.Studio.inlineHeadingAria),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByLabel(messages.Studio.moreActionsAria).click();
    await page
      .getByRole("menuitem", { name: messages.Studio.noteSettingsAction })
      .click();
    await page
      .getByRole("button", { name: messages.Studio.deleteAction })
      .click();
    await page
      .getByRole("button", { name: messages.Studio.deleteConfirm })
      .click();
    await page.waitForURL(new RegExp(`${ROUTES.admin}(\\?.*)?$`));
    expect(errors).toEqual([]);
  });

  test("admin drawer toggles publish and opens row overflow menu", async ({
    page,
  }) => {
    const { ownerEmail, ownerPassword } = getE2EEnv();
    test.skip(
      !ownerEmail || !ownerPassword,
      "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to verify authenticated admin drawer",
    );

    const errors = collectErrors(page);
    await page.goto(ROUTES.login);
    await page.getByLabel(messages.Login.emailLabel).fill(ownerEmail ?? "");
    await page
      .getByLabel(messages.Login.passwordLabel)
      .fill(ownerPassword ?? "");
    await page.getByRole("button", { name: messages.Login.submit }).click();
    await page.waitForURL(new RegExp(`${ROUTES.admin}$`));

    await expect(
      page.getByRole("heading", { level: 1, name: messages.Admin.title }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousA11yViolations(page);

    const firstSwitch = page.getByRole("switch").first();
    if ((await firstSwitch.count()) > 0) {
      const initialChecked =
        (await firstSwitch.getAttribute("aria-checked")) === "true";
      await firstSwitch.click();
      await expect(firstSwitch).toHaveAttribute(
        "aria-checked",
        initialChecked ? "false" : "true",
      );
      await firstSwitch.click();
      await expect(firstSwitch).toHaveAttribute(
        "aria-checked",
        initialChecked ? "true" : "false",
      );

      const firstMenu = page
        .getByRole("button", { name: /^Actions for / })
        .first();
      await firstMenu.click();
      await expect(
        page.getByRole("menuitem", { name: messages.Admin.copyLink }),
      ).toBeVisible();
      await expect(
        page.getByRole("menuitem", { name: messages.Admin.moveAction }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
    }

    expect(errors).toEqual([]);
  });

  test("owner skeletons are replaced by content on /admin and /admin/new", async ({
    page,
  }) => {
    const { ownerEmail, ownerPassword } = getE2EEnv();
    test.skip(
      !ownerEmail || !ownerPassword,
      "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to verify authenticated owner skeletons",
    );

    const errors = collectErrors(page);
    await page.goto(ROUTES.login);
    await page.getByLabel(messages.Login.emailLabel).fill(ownerEmail ?? "");
    await page
      .getByLabel(messages.Login.passwordLabel)
      .fill(ownerPassword ?? "");
    await page.getByRole("button", { name: messages.Login.submit }).click();
    await page.waitForURL(new RegExp(`${ROUTES.admin}(\\?.*)?$`));

    await expect(
      page.getByRole("heading", { level: 1, name: messages.Admin.title }),
    ).toBeVisible();
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await page.goto(ROUTES.adminNew);
    await expect(
      page.getByRole("heading", { level: 1, name: messages.Studio.newTitle }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: messages.Studio.createAction }),
    ).toBeVisible();
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
});
