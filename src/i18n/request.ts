import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE } from "@/config/constants";
import enMessages from "../../messages/en.json";

/**
 * Uses a static default locale without request headers/cookies so Next.js cacheComponents prerendering stays static.
 */
export function getStaticRequestConfig() {
  return {
    locale: DEFAULT_LOCALE,
    messages: enMessages,
  };
}

export default getRequestConfig(async () => getStaticRequestConfig());
