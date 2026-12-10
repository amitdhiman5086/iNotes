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
import { AdminFolders } from "@/features/admin/components/admin-folders";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { DEFAULT_LOCALE, ROUTES, getNotePath } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

vi.mock("@/features/folders/actions", () => ({
  createFolder: vi.fn(),
  updateFolder: vi.fn(),
  deleteFolder: vi.fn(),
}));
vi.mock("@/features/notes/actions", () => ({ setNotePublished: vi.fn() }));
vi.mock("@/features/admin/actions/seed-starter", () => ({
  seedStarterContent: vi.fn(),
}));

function makeNote(overrides: Partial<NoteSummary> = {}): NoteSummary {
  return {
    id: "note-1",
    ownerId: "owner-1",
    folderId: null,
    slug: "how-rag-works",
    title: "How RAG Works",
    topic: "AI Systems",
    tags: ["rag"],
    status: "published",
    position: 0,
    createdAt: "2026-12-05T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
    publishedAt: "2026-12-05T00:00:00.000Z",
    ...overrides,
  };
}

function makeFolder(overrides: Partial<FolderRecord> = {}): FolderRecord {
  return {
    id: "folder-1",
    ownerId: "owner-1",
    parentId: null,
    slug: "folder",
    title: "Folder",
    description: null,
    position: 0,
    status: "published",
    createdAt: "2026-12-05T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
    ...overrides,
  };
}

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
    const jsx = await AdminShell({ notes: [makeNote()], folders: [] });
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

  it("renders a View link only for published notes", () => {
    const publishedNote = makeNote();
    const draftNote = makeNote({
      id: "draft-note",
      slug: "draft-slug",
      status: "draft",
    });
    const html = renderWithIntl(
      createElement(AdminInventory, {
        notes: [publishedNote, draftNote],
      })
    );

    expect(html).toContain(`href="${getNotePath(publishedNote.slug)}"`);
    expect(html.split(enMessages.Admin.view).length - 1).toBe(1);
    expect(html).not.toContain(" disabled=");
    expect(html).toContain(enMessages.Admin.statusPublished);
    expect(html).toContain(enMessages.Admin.statusDraft);
    expect(html).toContain(enMessages.Admin.folderCreate);
    expect(html).toContain(enMessages.Admin.newNote);
  });

  it("renders notesLoadError when notes failed to load", async () => {
    const html = renderWithIntl(
      await AdminShell({ notes: null, folders: null })
    );

    expect(html).toContain(enMessages.Admin.notesLoadError);
    expect(html).not.toContain(enMessages.Admin.notesEmpty);
  });

  it("renders notesEmpty and the seed button for an empty library", () => {
    const html = renderWithIntl(createElement(AdminInventory, { notes: [] }));

    expect(html).toContain(enMessages.Admin.notesEmpty);
    expect(html).toContain(enMessages.Admin.seedStarter);
    expect(html).toContain("min-w-[150px]");
  });

  it("renders nested folder rows, status badges, and the create button", () => {
    const root = makeFolder({ id: "f-root", title: "Backend Series", slug: "backend-series" });
    const child = makeFolder({
      id: "f-child",
      parentId: "f-root",
      title: "Caching Chapter",
      slug: "caching",
      status: "draft",
    });
    const html = renderWithIntl(
      createElement(AdminFolders, { folders: [child, root] })
    );

    expect(html).toContain("Backend Series");
    expect(html).toContain("Caching Chapter");
    expect(html.indexOf("Backend Series")).toBeLessThan(
      html.indexOf("Caching Chapter")
    );
    expect(html).toContain(enMessages.Admin.statusPublished);
    expect(html).toContain(enMessages.Admin.statusDraft);
    expect(html).toContain("min-w-[76px]");
    expect(html).toContain(enMessages.Admin.folderCreate);
    expect(html).toContain("/folders/caching");
  });

  it("renders foldersLoadError for null and foldersEmpty for []", () => {
    const failed = renderWithIntl(
      createElement(AdminFolders, { folders: null })
    );
    const empty = renderWithIntl(
      createElement(AdminFolders, { folders: [] })
    );

    expect(failed).toContain(enMessages.Admin.foldersLoadError);
    expect(empty).toContain(enMessages.Admin.foldersEmpty);
  });
});
