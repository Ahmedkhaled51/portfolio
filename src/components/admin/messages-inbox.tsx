"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteMessageAction, setMessageReadAction } from "@/app/admin/(dashboard)/messages/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Message } from "@/server/messages";
import { ConfirmDialog } from "./confirm-dialog";

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function MessagesInbox({ messages, filter }: { messages: Message[]; filter: "all" | "unread" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState<Message | null>(null);

  function toggle(m: Message) {
    start(async () => {
      const r = await setMessageReadAction(m.id, !m.read);
      if (!r.ok) return void toast.error(r.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : "Something went wrong.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <nav aria-label="Filter messages" className="flex gap-2">
        <Button asChild size="sm" variant={filter === "all" ? "default" : "ghost"}>
          <Link href="/admin/messages">All</Link>
        </Button>
        <Button asChild size="sm" variant={filter === "unread" ? "default" : "ghost"}>
          <Link href="/admin/messages?filter=unread">Unread</Link>
        </Button>
      </nav>
      {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages here.</p>}
      {messages.map((m) => (
        <article key={m.id} className="space-y-2 rounded-lg border p-4" aria-label={`Message from ${m.name}`}>
          <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium text-white-50">{m.name}</span>
            <a href={`mailto:${m.email}`} className="text-lantern-400 underline-offset-2 hover:underline">
              {m.email}
            </a>
            <time dateTime={m.createdAt.toISOString()} className="text-muted-foreground">
              {when.format(m.createdAt)}
            </time>
            {!m.read && <Badge>New</Badge>}
          </header>
          {/* Plain text: React escapes it; whitespace-pre-wrap keeps the sender's line breaks. */}
          <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => toggle(m)}>
              {m.read ? "Mark as unread" : "Mark as read"}
            </Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(m)}>
              Delete
            </Button>
          </div>
        </article>
      ))}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete the message from ${deleting?.name ?? ""}?`}
        description="This can't be undone."
        confirmLabel="Delete message"
        pending={pending}
        onConfirm={() =>
          start(async () => {
            if (!deleting) return;
            const r = await deleteMessageAction(deleting.id);
            setDeleting(null);
            if (!r.ok) return void toast.error("Couldn't delete it.");
            toast.success("Deleted");
            router.refresh();
          })
        }
      />
    </div>
  );
}
