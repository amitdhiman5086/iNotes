import { beforeEach, describe, expect, it, vi } from "vitest";
import { toActionError } from "@/features/admin/action-result";
import { revalidatePublicContent } from "@/features/admin/revalidate";

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));

vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => {
  revalidatePath.mockClear();
});

describe("toActionError", () => {
  it("maps 23505, 23514 and other codes", () => {
    expect(toActionError({ code: "23505" })).toBe("slugTaken");
    expect(toActionError({ code: "23514" })).toBe("cycle");
    expect(toActionError({ code: "42P01" })).toBe("failed");
    expect(toActionError(null)).toBe("failed");
  });
});

describe("revalidatePublicContent", () => {
  it("hits home, sitemap, folder and note patterns, and admin", () => {
    revalidatePublicContent();

    expect(revalidatePath.mock.calls).toEqual([
      ["/"],
      ["/sitemap.xml"],
      ["/folders/[slug]", "page"],
      ["/notes/[slug]", "page"],
      ["/admin"],
    ]);
  });
});
