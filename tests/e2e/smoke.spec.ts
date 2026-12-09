import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@/config/constants";
import messages from "../../messages/en.json";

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
    expect(errors).toEqual([]);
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
});
