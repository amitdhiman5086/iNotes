import {
  PUBLIC_CACHE_REVALIDATE_SECONDS,
  PUBLIC_CACHE_TAGS,
} from "@/config/constants";

/** Next.js cache options for an anonymous read of a cacheable table. */
export function getPublicReadCache(
  url: string,
  method = "GET"
): RequestInit | null {
  if (method !== "GET") return null;
  const table = new URL(url).pathname.split("/").at(-1) ?? "";
  if (!Object.hasOwn(PUBLIC_CACHE_TAGS, table)) return null;
  return {
    cache: "force-cache",
    next: {
      revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS,
      tags: [PUBLIC_CACHE_TAGS[table as keyof typeof PUBLIC_CACHE_TAGS]],
    },
  };
}

/** Only for the anonymous client: owner reads must never enter this cache. */
export const publicFetch: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  return fetch(input, { ...init, ...getPublicReadCache(url, init?.method) });
};
