import type { MetadataRoute } from "next";
import { getTranslations } from "next-intl/server";
import { APP_NAME, BRAND_ICONS, ROUTES } from "@/config/constants";
import { INOTES_THEME } from "@/config/theme";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations("Metadata");
  return {
    name: t("title"),
    short_name: APP_NAME,
    description: t("description"),
    start_url: ROUTES.home,
    scope: ROUTES.home,
    display: "standalone",
    background_color: INOTES_THEME.colors.background,
    theme_color: INOTES_THEME.colors.foreground,
    categories: ["education", "productivity"],
    icons: [
      { src: BRAND_ICONS.svg, type: "image/svg+xml", sizes: "any" },
      { src: BRAND_ICONS.png192, type: "image/png", sizes: "192x192" },
      { src: BRAND_ICONS.png512, type: "image/png", sizes: "512x512" },
      {
        src: BRAND_ICONS.maskable512,
        type: "image/png",
        sizes: "512x512",
        purpose: "maskable",
      },
    ],
  };
}
