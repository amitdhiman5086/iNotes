import { expect, test } from "@playwright/test";
import { ROUTES } from "@/config/constants";

test.describe("smoke", () => {
  test("health endpoint reports ok", async ({ request }) => {
    const response = await request.get(ROUTES.apiHealth);
    expect(
      response.status(),
      "Staging may be Vercel-protected: set VERCEL_AUTOMATION_BYPASS_SECRET",
    ).toBe(200);
    expect((await response.json()).status).toBe("ok");
  });
});
