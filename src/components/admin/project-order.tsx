"use client";

import { toast } from "sonner";
import { reorderProjectsAction } from "@/app/admin/(dashboard)/projects/actions";
import type { ProjectListItem } from "@/server/projects";
import { SortableList } from "./sortable-list";

/** Drag (or Space + arrows) to set the order projects appear in on the site. */
export function ProjectOrder({ projects }: { projects: ProjectListItem[] }) {
  async function save(ids: string[]) {
    const result = await reorderProjectsAction(ids);
    if (result.ok) toast.success("Order saved");
    else toast.error(result.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : "The order couldn't be saved.");
  }
  return (
    <SortableList
      items={projects}
      label="Projects order"
      itemLabel={(p) => p.title}
      onReorder={save}
      renderItem={(p) => <span className="text-sm">{p.title}</span>}
    />
  );
}
