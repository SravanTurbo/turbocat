"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Connection } from "@/lib/api";
import { type SourceMeta } from "@/lib/sources";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SourcePicker } from "./source-picker";

type Step = "pick" | "configure" | "testing" | "done";

interface AddConnectionDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (connection: Connection) => void;
}

export function AddConnectionDialog({
  open,
  onClose,
  onCreated,
}: AddConnectionDialogProps) {
  const [step, setStep] = useState<Step>("pick");
  const [source, setSource] = useState<SourceMeta | null>(null);
  const [name, setName] = useState("");
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [testResult, setTestResult] = useState<{
    success: boolean;
    error: string | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  function reset() {
    setStep("pick");
    setSource(null);
    setName("");
    setCredentials({});
    setTestResult(null);
    setSaving(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleSourceSelect(s: SourceMeta) {
    setSource(s);
    setCredentials({});
  }

  function handleCredentialChange(key: string, value: string) {
    setCredentials((prev) => ({ ...prev, [key]: value }));
  }

  async function handleTestAndContinue() {
    if (!source) return;
    setStep("testing");
    try {
      const result = await api.connections.test({
        source: source.id,
        credentials,
      });
      setTestResult(result);
      setStep("done");
    } catch (err) {
      setTestResult({
        success: false,
        error: err instanceof Error ? err.message : "Test failed",
      });
      setStep("done");
    }
  }

  async function handleSave() {
    if (!source) return;
    setSaving(true);
    try {
      const conn = await api.connections.create({
        name: name || `${source.name} connection`,
        source: source.id,
        credentials,
      });
      toast.success("Connection created successfully");
      onCreated(conn);
      handleClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create connection");
      setSaving(false);
    }
  }

  const credsFilled =
    source?.fields.every((f) => credentials[f.key]?.trim()) ?? false;

  const STEP_TITLES: Record<Step, string> = {
    pick: "Add connection — Choose source",
    configure: "Add connection — Configure",
    testing: "Add connection — Testing credentials…",
    done: "Add connection — Test result",
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{STEP_TITLES[step]}</DialogTitle>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex gap-2 mb-2">
          {(["pick", "configure", "done"] as const).map((s, i) => (
            <div
              key={s}
              className={`flex items-center gap-1.5 text-xs ${
                step === s || (step === "testing" && s === "done")
                  ? "text-primary font-medium"
                  : "text-muted-foreground"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                  step === s || (step === "testing" && s === "done")
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border"
                }`}
              >
                {i + 1}
              </span>
              {["Source", "Credentials", "Test"][i]}
            </div>
          ))}
        </div>

        {/* Step: pick */}
        {step === "pick" && (
          <div className="space-y-4">
            <SourcePicker
              selected={source?.id ?? null}
              onSelect={handleSourceSelect}
            />
            <div className="flex justify-end">
              <Button
                disabled={!source}
                onClick={() => setStep("configure")}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Step: configure */}
        {step === "configure" && source && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="conn-name">Connection name</Label>
              <Input
                id="conn-name"
                placeholder={`${source.name} production`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {source.fields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={field.key}>{field.label}</Label>
                <Input
                  id={field.key}
                  type={field.type ?? "text"}
                  placeholder={field.placeholder}
                  value={credentials[field.key] ?? ""}
                  onChange={(e) =>
                    handleCredentialChange(field.key, e.target.value)
                  }
                />
              </div>
            ))}

            <div className="flex justify-between pt-1">
              <Button variant="ghost" onClick={() => setStep("pick")}>
                Back
              </Button>
              <Button disabled={!credsFilled} onClick={handleTestAndContinue}>
                Test connection
              </Button>
            </div>
          </div>
        )}

        {/* Step: testing */}
        {step === "testing" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">
              Testing credentials with {source?.name}…
            </p>
          </div>
        )}

        {/* Step: done (test result) */}
        {step === "done" && testResult && (
          <div className="space-y-4">
            <div
              className={`rounded-lg border p-4 flex gap-3 items-start ${
                testResult.success
                  ? "border-green-500/30 bg-green-500/5 text-green-700 dark:text-green-400"
                  : "border-destructive/30 bg-destructive/5 text-destructive"
              }`}
            >
              <span className="text-lg leading-none mt-0.5">
                {testResult.success ? "✓" : "✗"}
              </span>
              <div>
                <p className="font-medium text-sm">
                  {testResult.success ? "Connection successful" : "Connection failed"}
                </p>
                {testResult.error && (
                  <p className="text-xs mt-1 opacity-80">{testResult.error}</p>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {testResult.success
                ? "Credentials are valid. Save the connection to start building pipelines."
                : "You can still save the connection and fix credentials later."}
            </p>

            <div className="flex justify-between">
              <Button
                variant="ghost"
                onClick={() => setStep("configure")}
              >
                Back
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save connection"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
