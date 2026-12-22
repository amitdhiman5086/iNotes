import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../messages/en.json";
import { DEFAULT_LOCALE } from "@/config/constants";
import { folderKeys, noteKeys } from "@/config/query-keys";
import { AdminDrawer } from "@/features/admin/components/admin-drawer";
import type { AdminDashboardData } from "@/features/admin/dashboard-data";

export const TEST_OWNER_ID = "owner-1";

export function renderWithIntl(
  node: ReactNode,
  queryClient = new QueryClient()
): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={DEFAULT_LOCALE}
      messages={enMessages}
      timeZone="UTC"
    >
      <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}

export function renderAdminDrawer({
  notes,
  folders,
  nowMs,
}: AdminDashboardData & { nowMs: number }): string {
  const queryClient = new QueryClient();
  if (notes) {
    queryClient.setQueryData(noteKeys.owner.list(TEST_OWNER_ID), notes);
  }
  if (folders) {
    queryClient.setQueryData(folderKeys.owner.list(TEST_OWNER_ID), folders);
  }
  return renderWithIntl(
    <AdminDrawer ownerId={TEST_OWNER_ID} nowMs={nowMs} />,
    queryClient
  );
}
