"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { saveProjectAction } from "@/app/admin/(dashboard)/projects/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { toFieldIssues, type FieldIssue } from "@/lib/action-result";
import { projectInputSchema, type ProjectInput } from "@/lib/validation/project";
import { useAutosave } from "@/hooks/use-autosave";
import type { MediaItem } from "@/server/media";
import { GalleryEditor, type GalleryEntry } from "./gallery-editor";
import { MediaPicker } from "./media-picker";
import { MetricsEditor } from "./metrics-editor";

/** Form state: every input is a string (or boolean); converted to ProjectInput on submit. */
export type ProjectFormShape = {
  title: string;
  category: "ai_engineering" | "data_analytics" | "";
  status: "completed" | "in_progress" | "archived";
  featured: boolean;
  year: string;
  role: string;
  teamSize: string;
  summary: string;
  problem: string;
  motivation: string;
  solution: string;
  architecture: string;
  technologies: string;
  contribution: string;
  results: string;
  lesson: string;
  githubUrl: string;
  demoUrl: string;
  order: string;
  metrics: { label: string; value: string; context: string }[];
};

export function toFormShape(p?: ProjectInput): ProjectFormShape {
  return {
    title: p?.title ?? "",
    category: p?.category ?? "",
    status: p?.status ?? "completed",
    featured: p?.featured ?? false,
    year: p?.year ?? "",
    role: p?.role ?? "",
    teamSize: p?.teamSize != null ? String(p.teamSize) : "",
    summary: p?.summary ?? "",
    problem: p?.problem ?? "",
    motivation: p?.motivation ?? "",
    solution: p?.solution ?? "",
    architecture: p?.architecture ?? "",
    technologies: (p?.technologies ?? []).join(", "),
    contribution: p?.contribution ?? "",
    results: p?.results ?? "",
    lesson: p?.lesson ?? "",
    githubUrl: p?.githubUrl ?? "",
    demoUrl: p?.demoUrl ?? "",
    order: String(p?.order ?? 0),
    metrics: p?.metrics ?? [],
  };
}

export function toPayload(v: ProjectFormShape): unknown {
  const blankToNull = (s: string) => (s.trim() === "" ? null : s);
  return {
    ...v,
    category: v.category || undefined,
    year: blankToNull(v.year),
    role: blankToNull(v.role),
    teamSize: v.teamSize.trim() === "" ? null : Number(v.teamSize),
    lesson: blankToNull(v.lesson),
    technologies: v.technologies
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    order: v.order.trim() === "" ? 0 : Number(v.order),
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

const selectClass = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export type ProjectMedia = { cover: MediaItem | null; architecture: MediaItem | null; gallery: GalleryEntry[] };

type Props = {
  id: string | null;
  initial?: ProjectInput;
  /** Media items behind initial's ids, loaded by the edit page. */
  initialMedia?: ProjectMedia;
  publishState?: "draft" | "published";
};

export function ProjectForm({ id, initial, initialMedia, publishState = "draft" }: Props) {
  const router = useRouter();
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [mediaState, setMediaState] = useState<ProjectMedia>(initialMedia ?? { cover: null, architecture: null, gallery: [] });
  const [mediaDirty, setMediaDirty] = useState(false);
  const { register, control, handleSubmit, formState, reset, getValues } = useForm<ProjectFormShape>({
    defaultValues: toFormShape(initial),
  });
  const isDirty = formState.isDirty || mediaDirty;
  const changeMedia = (next: Partial<ProjectMedia>) => {
    setMediaState((m) => ({ ...m, ...next }));
    setMediaDirty(true);
  };
  const buildPayload = (values: ProjectFormShape) => ({
    ...(toPayload(values) as object),
    coverId: mediaState.cover?.id ?? null,
    architectureImageId: mediaState.architecture?.id ?? null,
    gallery: mediaState.gallery.map((g) => ({ mediaId: g.item.id, caption: g.caption })),
  });

  useUnsavedGuard(isDirty);

  // Spec §11: autosave drafts every 10 s; never publishes, never runs for a new or published project.
  const autosave = useAutosave({
    enabled: !!id && publishState === "draft" && isDirty && !sessionExpired,
    save: async () => {
      const values = getValues();
      const result = await saveProjectAction(id, buildPayload(values));
      if (result.ok) {
        reset(values);
        setMediaDirty(false);
      } else if (result.error === "UNAUTHORIZED") setSessionExpired(true);
      return result;
    },
  });

  const err = (path: string) => issues.find((i) => i.path === path)?.message;

  const onSubmit = handleSubmit(async (values) => {
    setSessionExpired(false);
    const payload = buildPayload(values);
    const local = projectInputSchema.safeParse(payload);
    if (!local.success) {
      setIssues(toFieldIssues(local.error.issues));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    const result = await saveProjectAction(id, payload);
    if (!result.ok) {
      if (result.error === "UNAUTHORIZED") {
        setSessionExpired(true);
        toast.error("Your session expired, please log in again.");
      } else {
        setIssues(result.issues ?? []);
        toast.error(result.message ?? "Please fix the highlighted fields.");
      }
      return;
    }
    setIssues([]);
    reset(values);
    setMediaDirty(false);
    toast.success("Saved");
    if (!id) router.replace(`/admin/projects/${result.data.id}`);
    else router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6" noValidate>
      {sessionExpired && (
        <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
          Your session expired, please log in again. Your changes are still here:{" "}
          <Link href="/admin/login" target="_blank" className="underline">
            sign in in a new tab
          </Link>
          , then press Save again.
        </p>
      )}

      <Field id="title" label="Title" error={err("title")}>
        <Input id="title" {...register("title")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="category" label="Category" error={err("category")}>
          <select id="category" className={selectClass} {...register("category")}>
            <option value="">Choose…</option>
            <option value="ai_engineering">AI Engineering</option>
            <option value="data_analytics">Data &amp; Analytics</option>
          </select>
        </Field>
        <Field id="status" label="Status" error={err("status")}>
          <select id="status" className={selectClass} {...register("status")}>
            <option value="completed">Completed</option>
            <option value="in_progress">In progress</option>
            <option value="archived">Archived</option>
          </select>
        </Field>
        <Field id="order" label="Order" error={err("order")} hint="Lower numbers come first.">
          <Input id="order" type="number" min={0} {...register("order")} />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register("featured")} /> Featured project
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="year" label="Year" error={err("year")}>
          <Input id="year" placeholder="2025" {...register("year")} />
        </Field>
        <Field id="role" label="Role" error={err("role")}>
          <Input id="role" placeholder="AI & Data Science Team Member" {...register("role")} />
        </Field>
        <Field id="teamSize" label="Team size" error={err("teamSize")}>
          <Input id="teamSize" type="number" min={1} {...register("teamSize")} />
        </Field>
      </div>

      <Field id="summary" label="Summary" error={err("summary")} hint="One or two sentences, max 280 characters.">
        <Textarea id="summary" rows={2} {...register("summary")} />
      </Field>
      <Field id="problem" label="Problem" error={err("problem")}>
        <Textarea id="problem" rows={3} {...register("problem")} />
      </Field>
      <Field id="motivation" label="Motivation" error={err("motivation")}>
        <Textarea id="motivation" rows={3} {...register("motivation")} />
      </Field>
      <Field id="solution" label="Solution" error={err("solution")}>
        <Textarea id="solution" rows={4} {...register("solution")} />
      </Field>
      <Field id="architecture" label="Architecture" error={err("architecture")}>
        <Textarea id="architecture" rows={4} {...register("architecture")} />
      </Field>
      <Field id="technologies" label="Technologies" error={err("technologies")} hint="Comma-separated.">
        <Input id="technologies" placeholder="Python, XGBoost, LangChain" {...register("technologies")} />
      </Field>
      <Field id="contribution" label="My contribution" error={err("contribution")}>
        <Textarea id="contribution" rows={4} {...register("contribution")} />
      </Field>
      <Field id="results" label="Results" error={err("results")}>
        <Textarea id="results" rows={3} {...register("results")} />
      </Field>

      <MetricsEditor control={control} register={register} />

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <MediaPicker kind="image" label="Cover image" value={mediaState.cover} onChange={(cover) => changeMedia({ cover })} />
          {err("coverId") && <p className="text-sm text-destructive">{err("coverId")}</p>}
        </div>
        <div>
          <MediaPicker
            kind="image"
            label="Architecture diagram"
            value={mediaState.architecture}
            onChange={(architecture) => changeMedia({ architecture })}
          />
          {err("architectureImageId") && <p className="text-sm text-destructive">{err("architectureImageId")}</p>}
        </div>
      </div>
      <GalleryEditor value={mediaState.gallery} onChange={(gallery) => changeMedia({ gallery })} />

      <Field id="lesson" label="What I'd do differently" error={err("lesson")}>
        <Textarea id="lesson" rows={2} {...register("lesson")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="githubUrl" label="GitHub URL" error={err("githubUrl")}>
          <Input id="githubUrl" type="url" placeholder="https://github.com/…" {...register("githubUrl")} />
        </Field>
        <Field id="demoUrl" label="Demo URL" error={err("demoUrl")}>
          <Input id="demoUrl" type="url" placeholder="https://…" {...register("demoUrl")} />
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={formState.isSubmitting}>
          Save
        </Button>
        {autosave.status === "saved" && autosave.lastSavedAt && (
          <p className="text-xs text-muted-foreground" role="status">
            Draft autosaved at {autosave.lastSavedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
    </form>
  );
}
