"use client";

import { useEffect } from "react";
import { recordOpened } from "@/features/notes/opened";
import {
  readOpenedSlugs,
  writeOpenedSlugs,
} from "@/features/notes/opened-store";

export function RecordOpened({ slug }: { slug: string }) {
  useEffect(() => {
    writeOpenedSlugs(recordOpened(readOpenedSlugs(), slug));
  }, [slug]);
  return null;
}
