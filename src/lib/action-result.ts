/** A serializable field problem for forms ("metrics.0.label" style paths). */
export type FieldIssue = { path: string; message: string };

export type ActionError = "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "IN_USE" | "STORAGE" | "CONFLICT" | "SERVER";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError; issues?: FieldIssue[]; message?: string };

export function toFieldIssues(issues: { path: PropertyKey[]; message: string }[]): FieldIssue[] {
  return issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message }));
}
