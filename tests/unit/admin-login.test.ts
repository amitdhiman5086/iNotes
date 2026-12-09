import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../messages/en.json";
import { renderWithIntl } from "./admin-login-helper";
import AdminRouteGroupLayout, { metadata as adminGroupMetadata } from "@/app/(admin)/layout";
import AdminLayout from "@/app/(admin)/admin/layout";
import AdminPage from "@/app/(admin)/admin/page";
import LoginPage from "@/app/(admin)/login/page";
import { AdminInventory } from "@/features/admin/components/admin-inventory";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { DEFAULT_LOCALE, ROUTES, getNotePath } from "@/config/constants";
import { SAMPLE_NOTES } from "@/data/sample-notes";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    getAll: () => [],
    set: vi.fn(),
  })),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn(async (namespace: keyof typeof enMessages) =>
    createTranslator({
      locale: DEFAULT_LOCALE,
      messages: enMessages,
      namespace,
    })
  ),
}));

describe("LoginForm", () => {
  it("renders localized form fields and submit button without outer server card", () => {
    const html = renderWithIntl(
      createElement(LoginForm, { redirectTo: ROUTES.admin })
    );

    expect(html).toContain(enMessages.Login.emailLabel);
    expect(html).toContain(enMessages.Login.emailPlaceholder);
    expect(html).toContain(enMessages.Login.passwordLabel);
    expect(html).toContain(enMessages.Login.submit);
    expect(html).not.toContain(enMessages.Login.title);
    expect(html).not.toContain(enMessages.Common.publicLibrary);
  });
});

describe("LoginPage", () => {
  it("renders localized Suspense fallback", async () => {
    const jsx = await LoginPage({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(jsx);

    expect(html).toContain(enMessages.Login.loading);
  });
});

describe("Admin route group layout", () => {
  it("sets noindex and nofollow robots metadata and passes children through", () => {
    expect(adminGroupMetadata.robots).toEqual({
      index: false,
      follow: false,
    });
    const html = renderToStaticMarkup(
      createElement(
        AdminRouteGroupLayout,
        null,
        createElement("section", null, "Admin child")
      )
    );
    expect(html).toContain("Admin child");
  });
});

describe("AdminShell & /admin routes", () => {
  it("renders localized server header, fixed-width action slots, and client leaves", async () => {
    const jsx = await AdminShell({ initialNotes: SAMPLE_NOTES });
    const html = renderWithIntl(jsx);

    expect(html).toContain(enMessages.Admin.title);
    expect(html).toContain(enMessages.Admin.description);
    expect(html).toContain(enMessages.Common.publicLibrary);
    expect(html).toContain(`href="${ROUTES.home}"`);
    expect(html).toContain("min-w-[110px]");
    expect(html).toContain(enMessages.Admin.signOut);
    expect(html).toContain(enMessages.Admin.inventoryTitle);
    expect(html).toContain("min-w-[76px]");
    expect(html).toContain("w-[78px]");
    expect(html).toContain(enMessages.Admin.copyLink);
    expect(html).toContain(enMessages.Admin.view);
    expect(html).toContain(enMessages.Admin.tabsRoadmap);
    expect(html).toContain(enMessages.Admin.roadmapTitle);
    expect(html).toContain(enMessages.Admin.roadmapSlice2Label);
    expect(html).toContain(ROUTES.login);
    expect(html).toContain(ROUTES.apiAiFormat);
  });

  it("renders localized Suspense fallbacks for AdminPage and AdminLayout", async () => {
    const pageHtml = renderToStaticMarkup(await AdminPage());
    const layoutHtml = renderToStaticMarkup(
      await AdminLayout({ children: createElement("div") })
    );

    expect(pageHtml).toContain(enMessages.Admin.loading);
    expect(layoutHtml).toContain(enMessages.Admin.checkingSession);
  });

  it("renders disabled View button for draft notes and link for published notes", () => {
    const publishedNote = { ...SAMPLE_NOTES[0], status: "published" as const };
    const draftNote = {
      ...SAMPLE_NOTES[0],
      id: "draft-note",
      slug: "draft-slug",
      status: "draft" as const,
    };
    const html = renderWithIntl(
      createElement(AdminInventory, {
        initialNotes: [publishedNote, draftNote],
      })
    );

    expect(html).toContain(`href="${getNotePath(publishedNote.slug)}"`);
    expect(html).toContain(`title="${enMessages.Admin.publishToViewTitle}"`);
    expect(html).toContain(enMessages.Admin.statusPublished);
    expect(html).toContain(enMessages.Admin.statusDraft);
  });
});
