import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../messages/en.json";
import { renderWithIntl } from "./admin-login-helper";
import AdminRouteGroupLayout, { metadata as adminGroupMetadata } from "@/app/(admin)/layout";
import AdminLayout from "@/app/(admin)/admin/layout";
import AdminPage from "@/app/(admin)/admin/page";
import NewNotePage from "@/app/(admin)/admin/new/page";
import EditNotePage from "@/app/(admin)/admin/notes/[id]/page";
import LoginPage from "@/app/(admin)/login/page";
import { AdminDrawer } from "@/features/admin/components/admin-drawer";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { DEFAULT_LOCALE, ROUTES, getAdminNotePath } from "@/config/constants";
import type { FolderRecord } from "@/features/folders/types";
import type { NoteSummary } from "@/features/notes/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/features/folders/actions", () => ({
  createFolder: vi.fn(),
  updateFolder: vi.fn(),
  deleteFolder: vi.fn(),
}));
vi.mock("@/features/notes/actions", () => ({
  setNotePublished: vi.fn(),
  moveNoteToFolder: vi.fn(),
  deleteNote: vi.fn(),
}));
vi.mock("@/features/admin/actions/seed-starter", () => ({
  seedStarterContent: vi.fn(),
}));

const FIXED_NOW_MS = Date.parse("2026-12-10T12:00:00.000Z");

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
    updatedAt: "2026-12-10T10:00:00.000Z",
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
  it("renders localized Suspense skeleton fallback", async () => {
    const jsx = await LoginPage({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(jsx);

    expect(html).toContain('role="status"');
    expect(html).toContain(`<span class="sr-only">${enMessages.Login.loading}</span>`);
    expect(html).toContain('data-slot="skeleton"');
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
  it("renders clean Drawer header with New note split button and Account menu without roadmap or subtitles", async () => {
    const jsx = await AdminShell({
      notes: [makeNote()],
      folders: [],
      nowMs: FIXED_NOW_MS,
    });
    const html = renderWithIntl(jsx);

    expect(html).toContain(enMessages.Admin.title);
    expect(html).toContain(enMessages.Admin.newNote);
    expect(html).toContain(`href="${ROUTES.adminNew}"`);
    expect(html).toContain(enMessages.Admin.newMenuAria);
    expect(html).toContain(enMessages.Admin.accountMenuAria);
    expect(html).toContain(enMessages.Admin.unfiledGroup);
    expect(html).toContain("2 hr. ago");
    expect(html).not.toContain("Slice Roadmap");
    expect(html).not.toContain("Notebook Inventory");
    expect(Object.keys(enMessages.Admin).some((k) => k.startsWith("roadmap"))).toBe(false);
  });

  it("renders localized Suspense skeleton fallbacks for AdminPage, AdminLayout, NewNotePage, and EditNotePage", async () => {
    const pageHtml = renderToStaticMarkup(await AdminPage());
    const layoutHtml = renderToStaticMarkup(
      await AdminLayout({ children: createElement("div") })
    );
    const newNoteHtml = renderToStaticMarkup(await NewNotePage());
    const editNoteHtml = renderToStaticMarkup(
      await EditNotePage({ params: Promise.resolve({ id: "note-1" }) })
    );

    expect(pageHtml).toContain('role="status"');
    expect(pageHtml).toContain(`<span class="sr-only">${enMessages.Admin.loading}</span>`);
    expect(pageHtml).toContain('data-slot="skeleton"');

    expect(layoutHtml).toContain('role="status"');
    expect(layoutHtml).toContain(`<span class="sr-only">${enMessages.Admin.checkingSession}</span>`);
    expect(layoutHtml).toContain('data-slot="skeleton"');

    expect(newNoteHtml).toContain('role="status"');
    expect(newNoteHtml).toContain(`<span class="sr-only">${enMessages.Studio.loading}</span>`);
    expect(newNoteHtml).toContain('data-slot="skeleton"');

    expect(editNoteHtml).toContain('role="status"');
    expect(editNoteHtml).toContain(`<span class="sr-only">${enMessages.Studio.loading}</span>`);
    expect(editNoteHtml).toContain('data-slot="skeleton"');
  });

  it("renders studio link, shape-distinct status dots, single inline publish switch, and overflow trigger per note", () => {
    const publishedNote = makeNote({ folderId: "folder-1" });
    const draftNote = makeNote({
      id: "draft-note",
      folderId: "folder-1",
      slug: "draft-slug",
      title: "Draft Note",
      status: "draft",
    });
    const html = renderWithIntl(
      createElement(AdminDrawer, {
        notes: [publishedNote, draftNote],
        folders: [makeFolder()],
        nowMs: FIXED_NOW_MS,
      })
    );

    expect(html).toContain(`href="${getAdminNotePath(publishedNote.id)}"`);
    expect(html).toContain(`href="${getAdminNotePath(draftNote.id)}"`);
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("bg-primary");
    expect(html).toContain("border-2 border-muted-foreground");
    expect(html).toContain(enMessages.Admin.statusPublished);
    expect(html).toContain(enMessages.Admin.statusDraft);
    expect(html).toContain('aria-label="Actions for How RAG Works"');
    expect(html).toContain('aria-label="Actions for Draft Note"');
  });

  it("renders load error alerts when notes or folders fail to load", async () => {
    const html = renderWithIntl(
      await AdminShell({ notes: null, folders: null, nowMs: FIXED_NOW_MS })
    );

    expect(html).toContain(enMessages.Admin.notesLoadError);
    expect(html).toContain(enMessages.Admin.foldersLoadError);
    expect(html).not.toContain(enMessages.Admin.notesEmpty);
  });

  it("renders sketch empty state and starter seed action when both notes and folders are empty", () => {
    const html = renderWithIntl(
      createElement(AdminDrawer, {
        notes: [],
        folders: [],
        nowMs: FIXED_NOW_MS,
      })
    );

    expect(html).toContain("<svg");
    expect(html).toContain(enMessages.Admin.notesEmpty);
    expect(html).toContain(enMessages.Admin.seedStarter);
  });

  it("renders series, nested chapters, draft badges, and folder overflow menus without position or path subtitles", () => {
    const root = makeFolder({
      id: "f-root",
      title: "Backend Series",
      slug: "backend-series",
    });
    const child = makeFolder({
      id: "f-child",
      parentId: "f-root",
      title: "Caching Chapter",
      slug: "caching",
      status: "draft",
    });
    const html = renderWithIntl(
      createElement(AdminDrawer, {
        notes: [],
        folders: [child, root],
        nowMs: FIXED_NOW_MS,
      })
    );

    expect(html).toContain("Backend Series");
    expect(html).toContain("Caching Chapter");
    expect(html.indexOf("Backend Series")).toBeLessThan(
      html.indexOf("Caching Chapter")
    );
    expect(html).toContain('aria-label="Folder actions for Backend Series"');
    expect(html).toContain('aria-label="Folder actions for Caching Chapter"');
    expect(html).toContain(enMessages.Admin.folderNotesEmpty);
    expect(html).not.toContain("/folders/caching");
  });
});
