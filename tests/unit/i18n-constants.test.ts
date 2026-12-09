import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import {
  ALL_TOPICS_KEY,
  APP_NAME,
  COPY_FEEDBACK_MS,
  DEFAULT_APP_URL,
  DEFAULT_LOCALE,
  ROUTES,
  SUPPORTED_LOCALES,
  getFolderPath,
  getNotePath,
} from "@/config/constants";
import { getStaticRequestConfig } from "@/i18n/request";

describe("central constants", () => {
  it("defines app identity, locale defaults, and feedback timing", () => {
    expect(APP_NAME).toBe("iNotes");
    expect(DEFAULT_APP_URL).toBe("http://localhost:3000");
    expect(DEFAULT_LOCALE).toBe("en");
    expect(SUPPORTED_LOCALES).toContain("en");
    expect(COPY_FEEDBACK_MS).toBeGreaterThan(0);
    expect(ALL_TOPICS_KEY).toBe("all");
  });

  it("defines canonical route paths and note path builder", () => {
    expect(ROUTES.home).toBe("/");
    expect(ROUTES.notes).toBe("/notes");
    expect(ROUTES.login).toBe("/login");
    expect(ROUTES.admin).toBe("/admin");
    expect(ROUTES.apiHealth).toBe("/api/health");
    expect(ROUTES.folders).toBe("/folders");
    expect(ROUTES.apiMcp).toBe("/api/mcp");
    expect(ROUTES.robots).toBe("/robots.txt");
    expect(ROUTES.sitemap).toBe("/sitemap.xml");
    expect(getNotePath("how-rag-works")).toBe("/notes/how-rag-works");
    expect(getFolderPath("backend-series")).toBe("/folders/backend-series");
  });
});

describe("messages/en.json catalog", () => {
  it("contains required top-level namespaces and non-empty strings", () => {
    expect(Object.keys(enMessages)).toEqual(
      expect.arrayContaining([
        "Metadata",
        "Common",
        "Library",
        "Folders",
        "NoteReader",
        "Diagram",
        "Login",
        "Admin",
      ])
    );

    for (const [namespace, entries] of Object.entries(enMessages)) {
      expect(typeof entries).toBe("object");
      for (const [key, value] of Object.entries(entries)) {
        expect(typeof value, `${namespace}.${key}`).toBe("string");
        expect(value.trim().length, `${namespace}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("includes metadata and core navigation copy", () => {
    expect(enMessages.Metadata.title).toContain(APP_NAME);
    expect(enMessages.Common.appName).toBe(APP_NAME);
  });
});

describe("i18n request config", () => {
  it("returns static default locale and messages without request headers", () => {
    const config = getStaticRequestConfig();
    expect(config.locale).toBe(DEFAULT_LOCALE);
    expect(config.messages).toEqual(enMessages);
  });
});
