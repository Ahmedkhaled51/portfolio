import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDb } from "@/db/client";
import { getRecentActivity } from "@/server/activity";
import { guardAdminPage } from "@/server/admin-guard";
import { getOverviewCounts } from "@/server/overview";

export const metadata = { title: "Overview" };

function Stat({ label, value, testId, detail }: { label: string; value: number; testId: string; detail?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-white-50" data-testid={testId}>
          {value}
        </p>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </CardContent>
    </Card>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

async function OverviewData() {
  await guardAdminPage();
  const db = getDb();
  const [counts, activity] = await Promise.all([getOverviewCounts(db), getRecentActivity(db, 8)]);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Projects"
          value={counts.projects.total}
          testId="count-projects-total"
          detail={`${counts.projects.published} published · ${counts.projects.draft} draft`}
        />
        <Stat label="Journal posts" value={counts.posts} testId="count-posts" />
        <Stat label="Journey chapters" value={counts.chapters} testId="count-chapters" />
        <Stat label="Unread messages" value={counts.unreadMessages} testId="count-unread-messages" />
      </div>
      <section aria-labelledby="activity-heading" className="space-y-3">
        <h2 id="activity-heading" className="text-lg font-semibold text-white-50">
          Recent activity
        </h2>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Changes you make will show up here.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {activity.map((a) => (
              <li key={a.id}>
                <span className="font-medium capitalize">{a.action}</span> {a.entity}{" "}
                <span className="text-muted-foreground">· {dateFormat.format(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Overview</h1>
      <nav aria-label="Quick links" className="flex flex-wrap gap-2">
        {[
          ["New project", "/admin/projects/new"],
          ["New post", "/admin/journal/new"],
          ["New chapter", "/admin/journey/new"],
          ["Read messages", "/admin/messages"],
        ].map(([label, href]) => (
          <Button key={href} asChild variant="secondary" size="sm">
            <Link href={href}>{label}</Link>
          </Button>
        ))}
      </nav>
      <Suspense fallback={<p>Loading counts…</p>}>
        <OverviewData />
      </Suspense>
    </div>
  );
}
