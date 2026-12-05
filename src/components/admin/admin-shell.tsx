"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, ExternalLink, LogOut, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SampleNoteRecord } from "@/data/sample-notes";
import type { NoteStatus } from "@/lib/markdown/parse-note";

export function AdminShell({
  initialNotes,
}: {
  initialNotes: SampleNoteRecord[];
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
        setIsSigningOut(false);
        return;
      }
      // Full document navigation clears Next.js <Activity> hidden route state and segment caches.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign out");
      setIsSigningOut(false);
    }
  }

  function toggleStatus(id: string, checked: boolean) {
    const nextStatus: NoteStatus = checked ? "published" : "draft";
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: nextStatus } : n))
    );
    toast.success(`Preview status set to ${nextStatus}`);
  }

  async function copyShareLink(slug: string) {
    const url = `${window.location.origin}/notes/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied");
    } catch {
      toast.error("Could not copy link");
    }
  }

  const publishedCount = notes.filter((n) => n.status === "published").length;
  const draftCount = notes.length - publishedCount;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <div>
          <h1 className="font-hand text-3xl font-bold leading-none text-foreground">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Manage daily visual notes, publish toggles, and OpenRouter AI Assist.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Public Library
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="min-w-[110px] justify-center"
          >
            <LogOut className="size-4" strokeWidth={1.75} />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </Button>
        </div>
      </header>

      <Tabs defaultValue="notes" className="space-y-4">
        <TabsList>
          <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
          <TabsTrigger value="setup">Slice Roadmap</TabsTrigger>
        </TabsList>

        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-hand text-2xl font-bold">
                Notebook Inventory
              </CardTitle>
              <CardDescription>
                {publishedCount} published, {draftCount} draft. Toggle status below
                to preview local visibility behavior before Supabase wiring (Slice 3).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-0 px-0">
              {notes.map((note, idx) => (
                <div key={note.id}>
                  {idx > 0 ? <Separator /> : null}
                  <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 md:flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            note.status === "published" ? "default" : "secondary"
                          }
                          className="min-w-[76px] justify-center"
                        >
                          {note.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {note.topic}
                        </span>
                      </div>
                      <p className="font-hand text-2xl font-bold text-foreground">
                        {note.title}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        /notes/{note.slug}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <span>Publish</span>
                        <Switch
                          checked={note.status === "published"}
                          onCheckedChange={(checked) =>
                            toggleStatus(note.id, checked)
                          }
                          aria-label={`Toggle publish for ${note.title}`}
                        />
                      </label>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyShareLink(note.slug)}
                      >
                        <Copy className="size-3.5" strokeWidth={1.75} />
                        Copy Link
                      </Button>

                      {note.status === "published" ? (
                        <Link
                          href={`/notes/${note.slug}`}
                          className={buttonVariants({
                            variant: "secondary",
                            size: "sm",
                            className: "w-[78px] justify-center",
                          })}
                        >
                          <ExternalLink className="size-3.5" strokeWidth={1.75} />
                          View
                        </Link>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled
                          title="Publish note to view publicly"
                          className="w-[78px] justify-center"
                        >
                          <ExternalLink className="size-3.5" strokeWidth={1.75} />
                          View
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="setup">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-hand text-2xl font-bold">
                <Sparkles className="size-4 text-primary" strokeWidth={1.75} />
                Next Build Slices
              </CardTitle>
              <CardDescription>
                Slice 1 (scaffold, theme.ts, shadcn/ui, motion, Public Library &amp;
                diagram reader) is active. Upcoming PR Factory issues wire persistence
                and AI Assist:
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-foreground">
              <p>
                <strong>Slice 2:</strong> Extended parser hardening + technical/sketch
                diagram toggle.
              </p>
              <p>
                <strong>Slice 3:</strong> Supabase SQL migration, RLS, and owner{" "}
                <code className="font-mono">/login</code> guard.
              </p>
              <p>
                <strong>Slice 4:</strong> Split Markdown editor, create/edit/delete,
                live preview sync.
              </p>
              <p>
                <strong>Slice 5:</strong> OpenRouter{" "}
                <code className="font-mono">/api/ai/format</code> anti-slop Assist +
                Playwright E2E checks.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
