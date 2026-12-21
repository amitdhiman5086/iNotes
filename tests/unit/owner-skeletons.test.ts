import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminDrawerSkeleton } from "@/features/admin/components/admin-skeletons";
import {
  NewNoteSkeleton,
  StudioCanvasSkeleton,
} from "@/features/admin/components/studio/studio-skeletons";
import { LoginCardSkeleton } from "@/features/auth/components/login-skeleton";

function assertSkeletonRegion(html: string, label: string, minShapes: number) {
  expect(html).toContain('role="status"');
  expect(html).toContain(`<span class="sr-only">${label}</span>`);
  expect(html).toContain('<div aria-hidden="true">');
  expect(html.split(label)).toHaveLength(2);
  expect(html.match(/data-slot="skeleton"/g)?.length ?? 0).toBeGreaterThanOrEqual(
    minShapes,
  );
  // Visible skeleton container should not render plain loading text outside sr-only.
  const withoutSrOnly = html.replace(/<span class="sr-only">.*?<\/span>/, "");
  expect(withoutSrOnly).not.toContain(label);
}

describe("owner route skeletons", () => {
  it("renders AdminDrawerSkeleton matching the Drawer header and grouped rows", () => {
    const html = renderToStaticMarkup(
      createElement(AdminDrawerSkeleton, { label: "Loading dashboard..." }),
    );
    assertSkeletonRegion(html, "Loading dashboard...", 12);
    expect(html).toContain("max-w-4xl");
    expect(html).toContain("rounded-xl border border-border bg-card");
  });

  it("renders NewNoteSkeleton matching the card form grid", () => {
    const html = renderToStaticMarkup(
      createElement(NewNoteSkeleton, { label: "Loading studio..." }),
    );
    assertSkeletonRegion(html, "Loading studio...", 10);
    expect(html).toContain('data-slot="card"');
    expect(html).toContain("sm:grid-cols-2");
  });

  it("renders StudioCanvasSkeleton matching the sticky top bar and paper canvas", () => {
    const html = renderToStaticMarkup(
      createElement(StudioCanvasSkeleton, { label: "Loading studio..." }),
    );
    assertSkeletonRegion(html, "Loading studio...", 10);
    expect(html).toContain("min-h-dvh");
    expect(html).toContain("max-w-3xl rounded-xl border border-border bg-card");
    expect(html).toContain("aspect-[16/9]");
  });

  it("renders LoginCardSkeleton matching the sign-in card dimensions", () => {
    const html = renderToStaticMarkup(
      createElement(LoginCardSkeleton, { label: "Loading sign-in..." }),
    );
    assertSkeletonRegion(html, "Loading sign-in...", 7);
    expect(html).toContain("max-w-md");
    expect(html).toContain('data-slot="card"');
  });
});
