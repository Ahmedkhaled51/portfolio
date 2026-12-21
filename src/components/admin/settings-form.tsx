"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { saveSettingsAction } from "@/app/admin/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { toFieldIssues, type FieldIssue } from "@/lib/action-result";
import { settingsSchema, type Settings } from "@/lib/validation/settings";
import type { MediaItem } from "@/server/media";
import { MediaPicker } from "./media-picker";
import { SessionExpiredBanner } from "./post-form";

type Props = { initial: Settings; initialSocialImage: MediaItem | null; initialMapImage: MediaItem | null };

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-lg border p-4">
      <legend className="px-1 text-base font-semibold text-white-50">{title}</legend>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {children}
    </fieldset>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const NAV_LABELS = { projects: "Projects", journal: "Journal", journey: "Journey", about: "About", contact: "Contact" } as const;
const HOTSPOT_LABELS = {
  map: "The map on the wall",
  laptop: "The laptop",
  journal: "The notebook",
  me: "You at the desk",
  coffee: "The coffee cup",
} as const;

export function SettingsForm({ initial, initialSocialImage, initialMapImage }: Props) {
  const [s, setS] = useState<Settings>(initial);
  const [socialImage, setSocialImage] = useState(initialSocialImage);
  const [mapImage, setMapImage] = useState(initialMapImage);
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expired, setExpired] = useState(false);
  useUnsavedGuard(dirty);

  function patch<K extends keyof Settings>(section: K, value: Partial<Settings[K]>) {
    setS((prev) => ({ ...prev, [section]: { ...prev[section], ...value } }));
    setDirty(true);
  }
  const err = (p: string) => issues.find((i) => i.path === p)?.message;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const values: Settings = {
      ...s,
      seo: { ...s.seo, socialImageId: socialImage?.id ?? null },
      journey: { mapImageId: mapImage?.id ?? null },
    };
    const local = settingsSchema.safeParse(values);
    if (!local.success) {
      setIssues(toFieldIssues(local.error.issues));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    const r = await saveSettingsAction(values);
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
    toast.success("Settings saved");
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6" noValidate>
      {expired && <SessionExpiredBanner />}

      <Section title="Search & sharing" hint="How the site looks in Google results and when a link is shared on LinkedIn or WhatsApp.">
        <div className="space-y-1">
          <Label htmlFor="seo-title">Title template</Label>
          <Input id="seo-title" value={s.seo.titleTemplate} onChange={(e) => patch("seo", { titleTemplate: e.target.value })} />
          <p className="text-xs text-muted-foreground">%s is replaced by the page name, e.g. “Projects · Ahmed Khaled”.</p>
          {err("seo.titleTemplate") && <p className="text-sm text-destructive">{err("seo.titleTemplate")}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="seo-desc">Description</Label>
          <Textarea id="seo-desc" rows={2} value={s.seo.description} onChange={(e) => patch("seo", { description: e.target.value })} />
          {err("seo.description") && <p className="text-sm text-destructive">{err("seo.description")}</p>}
        </div>
        <MediaPicker
          kind="image"
          label="Share image"
          value={socialImage}
          onChange={(m) => {
            setSocialImage(m);
            setDirty(true);
          }}
        />
      </Section>

      <Section title="Menu" hint="Which pages appear in the top menu. A hidden page still works if someone has its link.">
        <div className="flex flex-wrap gap-4">
          {(Object.keys(NAV_LABELS) as (keyof typeof NAV_LABELS)[]).map((k) => (
            <Toggle key={k} label={NAV_LABELS[k]} checked={s.nav[k]} onChange={(v) => patch("nav", { [k]: v })} />
          ))}
        </div>
      </Section>

      <Section title="Footer" hint="The small line at the very bottom of every page.">
        <div className="space-y-1">
          <Label htmlFor="footer-text">Footer text</Label>
          <Input id="footer-text" value={s.footer.text} onChange={(e) => patch("footer", { text: e.target.value })} />
          {err("footer.text") && <p className="text-sm text-destructive">{err("footer.text")}</p>}
        </div>
      </Section>

      <Section title="Contact & availability" hint="The “Open to remote roles” pill near your name, and whether a new message also sends you an email.">
        <Toggle label="Show the availability pill" checked={s.availabilityPill.show} onChange={(v) => patch("availabilityPill", { show: v })} />
        <Toggle label="Email me when a new message arrives" checked={s.contact.notifyByEmail} onChange={(v) => patch("contact", { notifyByEmail: v })} />
      </Section>

      <Section title="Room labels" hint="The small labels that appear when a visitor hovers the objects in your room. Clicking them is optional: scrolling shows everything.">
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(HOTSPOT_LABELS) as (keyof typeof HOTSPOT_LABELS)[]).map((k) => (
            <div key={k} className="space-y-1">
              <Label htmlFor={`hotspot-${k}`}>{HOTSPOT_LABELS[k]}</Label>
              <Input
                id={`hotspot-${k}`}
                value={s.hotspots.labels[k]}
                onChange={(e) => patch("hotspots", { labels: { ...s.hotspots.labels, [k]: e.target.value } })}
              />
              {err(`hotspots.labels.${k}`) && <p className="text-sm text-destructive">{err(`hotspots.labels.${k}`)}</p>}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Journey map" hint="The illustrated map behind the journey. Once it's here, you place each chapter's lantern by clicking on it.">
        <MediaPicker
          kind="image"
          label="Journey map image"
          value={mapImage}
          onChange={(m) => {
            setMapImage(m);
            setDirty(true);
          }}
        />
      </Section>

      <Button type="submit" disabled={saving}>
        Save settings
      </Button>
    </form>
  );
}
