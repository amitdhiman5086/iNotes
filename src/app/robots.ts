import type { MetadataRoute } from "next";
import { ROUTES } from "@/config/constants";
import { resolveAppOrigin } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ROUTES.home,
        disallow: [ROUTES.admin, ROUTES.login, ROUTES.apiMcp],
      },
    ],
    sitemap: `${resolveAppOrigin()}${ROUTES.sitemap}`,
  };
}
