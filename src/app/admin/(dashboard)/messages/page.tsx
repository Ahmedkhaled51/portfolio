import { Suspense } from "react";
import { MessagesInbox } from "@/components/admin/messages-inbox";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listMessages } from "@/server/messages";

export const metadata = { title: "Messages" };

type Props = { searchParams: Promise<{ filter?: string }> };

async function Inbox({ searchParams }: Props) {
  await guardAdminPage();
  const filter = (await searchParams).filter === "unread" ? "unread" : "all";
  return <MessagesInbox messages={await listMessages(getDb(), { filter })} filter={filter} />;
}

export default function MessagesPage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Messages</h1>
      <Suspense fallback={<p>Loading messages…</p>}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
