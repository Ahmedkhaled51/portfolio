"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { saveProfileAction } from "@/app/admin/(dashboard)/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { toFieldIssues, type FieldIssue } from "@/lib/action-result";
import { profileInputSchema, type ProfileInput } from "@/lib/validation/profile";
import type { MediaItem } from "@/server/media";
import { MediaPicker } from "./media-picker";
import { SessionExpiredBanner } from "./post-form";

type Props = { initial: ProfileInput; initialCv: MediaItem | null };

export function ProfileForm({ initial, initialCv }: Props) {
  const [v, setV] = useState({ ...initial, roles: initial.preferredRoles.join("\n") });
  const [links, setLinks] = useState(initial.socialLinks.length ? initial.socialLinks : [{ label: "", url: "" }]);
  const [cv, setCv] = useState<MediaItem | null>(initialCv);
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expired, setExpired] = useState(false);
  useUnsavedGuard(dirty);

  const set = (patch: Partial<typeof v>) => {
    setV((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };
  const setLink = (i: number, patch: Partial<{ label: string; url: string }>) => {
    setLinks((prev) => prev.map((l, j) => (j === i ? { ...l, ...patch } : l)));
    setDirty(true);
  };
  const err = (p: string) => issues.find((i) => i.path === p)?.message;
  const errUnder = (p: string) => issues.find((i) => i.path === p || i.path.startsWith(`${p}.`))?.message;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { roles, ...rest } = v;
    const values: ProfileInput = {
      ...rest,
      preferredRoles: roles
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
      socialLinks: links.filter((l) => l.label.trim() || l.url.trim()),
      cvMediaId: cv?.id ?? null,
    };
    const local = profileInputSchema.safeParse(values);
    if (!local.success) {
      setIssues(toFieldIssues(local.error.issues));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    const r = await saveProfileAction(values);
    setSaving(false);
    if (!r.ok) {
      if (r.error === "UNAUTHORIZED") setExpired(true);
      else {
        setIssues(r.issues ?? []);
        toast.error(r.message ?? "Please fix the highlighted fields.");
      }
      return;
    }
    setIssues([]);
    setDirty(false);
    toast.success("Profile saved");
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6" noValidate>
      {expired && <SessionExpiredBanner />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="p-name">Name</Label>
          <Input id="p-name" value={v.name} onChange={(e) => set({ name: e.target.value })} />
          {err("name") && <p className="text-sm text-destructive">{err("name")}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-headline">Headline</Label>
          <Input id="p-headline" value={v.headline} onChange={(e) => set({ headline: e.target.value })} />
          {err("headline") && <p className="text-sm text-destructive">{err("headline")}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="p-about">About</Label>
        <Textarea id="p-about" rows={8} value={v.about} onChange={(e) => set({ about: e.target.value })} />
        {err("about") && <p className="text-sm text-destructive">{err("about")}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="p-goals">Career goals</Label>
        <Textarea id="p-goals" rows={3} value={v.careerGoals} onChange={(e) => set({ careerGoals: e.target.value })} />
      </div>

      <fieldset className="space-y-3 rounded-lg border p-4">
        <legend className="px-1 text-base font-semibold text-white-50">Availability</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.available} onChange={(e) => set({ available: e.target.checked })} />
          Open to work
        </label>
        <div className="space-y-1">
          <Label htmlFor="p-avail">Availability text</Label>
          <Input id="p-avail" value={v.availabilityText} onChange={(e) => set({ availabilityText: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-roles">Preferred roles (one per line)</Label>
          <Textarea id="p-roles" rows={4} value={v.roles} onChange={(e) => set({ roles: e.target.value })} />
          {errUnder("preferredRoles") && <p className="text-sm text-destructive">{errUnder("preferredRoles")}</p>}
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border p-4">
        <legend className="px-1 text-base font-semibold text-white-50">Contact & links</legend>
        <div className="space-y-1">
          <Label htmlFor="p-email">Public contact email</Label>
          <Input id="p-email" type="email" value={v.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} />
          <p className="text-xs text-muted-foreground">Shown on the site. Leave it empty to show only the contact form.</p>
          {err("contactEmail") && <p className="text-sm text-destructive">{err("contactEmail")}</p>}
        </div>
        {links.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
            <div className="space-y-1">
              <Label htmlFor={`p-link-${i}-label`}>{`Social link ${i + 1} label`}</Label>
              <Input id={`p-link-${i}-label`} value={l.label} onChange={(e) => setLink(i, { label: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`p-link-${i}-url`}>{`Social link ${i + 1} URL`}</Label>
              <Input id={`p-link-${i}-url`} type="url" value={l.url} onChange={(e) => setLink(i, { url: e.target.value })} />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove social link ${i + 1}`}
              onClick={() => {
                setLinks((prev) => prev.filter((_, j) => j !== i));
                setDirty(true);
              }}
            >
              Remove
            </Button>
            {(err(`socialLinks.${i}.label`) ?? err(`socialLinks.${i}.url`)) && (
              <p className="text-sm text-destructive sm:col-span-3">{err(`socialLinks.${i}.label`) ?? err(`socialLinks.${i}.url`)}</p>
            )}
          </div>
        ))}
        {links.length < 8 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setLinks((prev) => [...prev, { label: "", url: "" }])}>
            Add link
          </Button>
        )}
      </fieldset>

      <fieldset className="space-y-2 rounded-lg border p-4">
        <legend className="px-1 text-base font-semibold text-white-50">CV</legend>
        <MediaPicker
          kind="cv"
          label="CV (PDF)"
          value={cv}
          onChange={(m) => {
            setCv(m);
            setDirty(true);
          }}
        />
        <p className="text-xs text-muted-foreground">PDF only, up to 5 MB. Visitors download it from the site.</p>
        {err("cvMediaId") && <p className="text-sm text-destructive">{err("cvMediaId")}</p>}
      </fieldset>

      <Button type="submit" disabled={saving}>
        Save profile
      </Button>
    </form>
  );
}
