/** Projects seeded into the e2e database by scripts/e2e-prepare.ts. */
export const E2E_PROJECTS = {
  ai: {
    title: "E2E Published AI Project",
    slug: "e2e-published-ai-project",
    category: "ai_engineering",
    summary: "A published AI test project.",
    problem: "A test problem statement.",
    metrics: [{ label: "Recall", value: "0.81", context: "XGBoost · real test set" }],
    publish: true,
  },
  data: {
    title: "E2E Published Data Project",
    slug: "e2e-published-data-project",
    category: "data_analytics",
    summary: "A published data test project.",
    problem: "",
    metrics: [],
    publish: true,
  },
  draft: {
    title: "E2E Hidden Draft Project",
    slug: "e2e-hidden-draft-project",
    category: "ai_engineering",
    summary: "Must never appear publicly.",
    problem: "",
    metrics: [],
    publish: false,
  },
  xss: {
    title: "E2E Script Probe",
    slug: "e2e-script-probe",
    category: "data_analytics",
    summary: "<script>alert(1)</script>",
    problem: "",
    metrics: [],
    publish: true,
  },
} as const;

/** Journal posts seeded by scripts/e2e-prepare.ts. `publishOffsetMs`: null = draft, else published at now + offset. */
export const E2E_POSTS = {
  published: { title: "E2E Published Post", slug: "e2e-published-post", publishOffsetMs: -60_000 },
  draft: { title: "E2E Draft Post", slug: "e2e-draft-post", publishOffsetMs: null },
  scheduled: { title: "E2E Scheduled Post", slug: "e2e-scheduled-post", publishOffsetMs: 7 * 86_400_000 },
} as const;

/** Contact messages seeded for the inbox e2e (Plan 3 builds the public form). */
export const E2E_MESSAGE = {
  name: "E2E Recruiter",
  email: "recruiter@example.test",
  body: "Hello <b>Ahmed</b>\nAre you open to remote roles?",
};

/** Journey chapters for the public pages e2e: one published, one draft. */
export const E2E_CHAPTERS = {
  published: { title: "E2E Lantern Chapter", slug: "e2e-lantern-chapter", summary: "A lit lantern on the public site.", publish: true },
  draft: { title: "E2E Draft Chapter", slug: "e2e-draft-chapter", summary: "Not ready yet.", publish: false },
};
