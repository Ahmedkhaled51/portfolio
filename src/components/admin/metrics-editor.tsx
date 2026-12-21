"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useFieldArray, type Control, type UseFormRegister } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectFormShape } from "./project-form";

const MAX_METRICS = 12;

export function MetricsEditor({
  control,
  register,
}: {
  control: Control<ProjectFormShape>;
  register: UseFormRegister<ProjectFormShape>;
}) {
  const { fields, append, remove, move } = useFieldArray({ control, name: "metrics" });

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Results: metrics</legend>
      <p className="text-xs text-muted-foreground">
        Real numbers with their context (model · test set · dataset). Never accuracy alone on imbalanced data.
      </p>
      {fields.map((field, i) => (
        <div key={field.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_1fr_2fr_auto]">
          <Input aria-label={`Metric ${i + 1} label`} placeholder="Recall" {...register(`metrics.${i}.label`)} />
          <Input aria-label={`Metric ${i + 1} value`} placeholder="0.81" {...register(`metrics.${i}.value`)} />
          <Input
            aria-label={`Metric ${i + 1} context`}
            placeholder="XGBoost · real test set · 285K transactions"
            {...register(`metrics.${i}.context`)}
          />
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label={`Move metric ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
              <ArrowUp aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move metric ${i + 1} down`}
              disabled={i === fields.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown aria-hidden />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove metric ${i + 1}`} onClick={() => remove(i)}>
              <Trash2 aria-hidden />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        disabled={fields.length >= MAX_METRICS}
        onClick={() => append({ label: "", value: "", context: "" })}
      >
        Add metric
      </Button>
    </fieldset>
  );
}
