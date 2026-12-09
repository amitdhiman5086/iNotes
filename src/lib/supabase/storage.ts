import {
  NOTE_IMAGES_BUCKET,
  STORAGE_PUBLIC_OBJECT_PREFIX,
} from "@/config/constants";

export function getNoteImagePublicUrl(path: string, baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${base}${STORAGE_PUBLIC_OBJECT_PREFIX}/${NOTE_IMAGES_BUCKET}/${encodedPath}`;
}
