export default function RunsPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Run History</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Job run log — status, rows synced, errors.
        </p>
      </div>
      <div className="rounded-lg border border-border border-dashed flex items-center justify-center py-24 text-muted-foreground text-sm">
        Coming in Step 3 — needs active pipelines running.
      </div>
    </div>
  );
}
