import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../messages/en.json";
import { renderWithIntl } from "./admin-login-helper";
import LoginPage from "@/app/login/page";
import { LoginForm } from "@/components/auth/login-form";
import { DEFAULT_LOCALE, ROUTES } from "@/config/constants";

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
