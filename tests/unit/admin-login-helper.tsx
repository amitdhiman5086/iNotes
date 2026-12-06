import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../messages/en.json";
import { DEFAULT_LOCALE } from "@/config/constants";

export function renderWithIntl(node: ReactNode): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={DEFAULT_LOCALE}
      messages={enMessages}
      timeZone="UTC"
    >
      {node}
    </NextIntlClientProvider>
  );
}
