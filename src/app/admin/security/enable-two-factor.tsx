"use client";

import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Setup = { qrDataUrl: string; secret: string; backupCodes: string[] };

export function EnableTwoFactor() {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const password = String(new FormData(event.currentTarget).get("password"));
    const { data, error: enableError } = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (enableError || !data || !("totpURI" in data)) {
      setError("Password incorrect, or 2FA could not be started.");
      return;
    }
    const secret = new URL(data.totpURI).searchParams.get("secret") ?? "";
    setSetup({ qrDataUrl: await QRCode.toDataURL(data.totpURI), secret, backupCodes: data.backupCodes });
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (verifyError) {
      setError("That code didn't work. Check the time on your phone and try again.");
      return;
    }
    setDone(true);
  }

  if (done && setup) {
    return (
      <div className="space-y-4">
        <p className="font-medium text-ok-400">2FA is on.</p>
        <p className="text-sm">
          Save these backup codes somewhere safe (a password manager). Each one works once if you lose your phone.
          They will not be shown again.
        </p>
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
          {setup.backupCodes.map((c) => (
            <li key={c} className="rounded bg-night-800 px-2 py-1">
              {c}
            </li>
          ))}
        </ul>
        <Button onClick={() => router.push("/admin")}>I saved them, continue</Button>
      </div>
    );
  }

  if (setup) {
    return (
      <form method="post" onSubmit={verify} className="space-y-4">
        <p className="text-sm">Scan this with your authenticator app (Google Authenticator, 1Password, Authy…).</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={setup.qrDataUrl} alt="QR code for your authenticator app" width={200} height={200} className="rounded bg-white p-2" />
        <p className="text-xs text-muted-foreground">
          Can&apos;t scan? Enter this key manually: <code className="font-mono">{setup.secret}</code>
        </p>
        <div className="space-y-2">
          <Label htmlFor="code">Authenticator code</Label>
          <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          Verify and turn on 2FA
        </Button>
      </form>
    );
  }

  return (
    <form method="post" onSubmit={start} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">Confirm your password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Set up 2FA
      </Button>
    </form>
  );
}
