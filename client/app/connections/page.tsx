"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, type Connection } from "@/lib/api";
import { getSource } from "@/lib/sources";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/connections/status-badge";
import { AddConnectionDialog } from "@/components/connections/add-connection-dialog";

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
        <svg
          className="w-7 h-7 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
      </div>
      <div>
        <p className="font-semibold text-sm">No connections yet</p>
        <p className="text-sm text-muted-foreground mt-1">
          Connect a data source to start syncing.
        </p>
      </div>
      <Button onClick={onAdd}>Add connection</Button>
    </div>
  );
}

function ConnectionRow({
  conn,
  onRetest,
}: {
  conn: Connection;
  onRetest: (id: string) => void;
}) {
  const [retesting, setRetesting] = useState(false);
  const source = getSource(conn.source);

  async function handleRetest() {
    setRetesting(true);
    try {
      await onRetest(conn.connection_id);
    } finally {
      setRetesting(false);
    }
  }

  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
      <td className="px-6 py-4">
        <div className="flex flex-col gap-0.5">
          <span className="font-medium text-sm">{conn.name}</span>
          <span className="text-xs text-muted-foreground">
            {source?.name ?? conn.source}
          </span>
        </div>
      </td>
      <td className="px-6 py-4">
        <StatusBadge status={conn.status} />
      </td>
      <td className="px-6 py-4 text-sm text-muted-foreground">
        {formatDate(conn.last_tested_at)}
      </td>
      <td className="px-6 py-4 text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRetest}
          disabled={retesting}
        >
          {retesting ? "Testing…" : "Test"}
        </Button>
      </td>
    </tr>
  );
}

function TableSkeleton() {
  return (
    <>
      {[...Array(3)].map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="px-6 py-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-20" />
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-5 w-16 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-28" />
          </td>
          <td className="px-6 py-4" />
        </tr>
      ))}
    </>
  );
}

export default function ConnectionsPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    api.connections
      .list()
      .then(setConnections)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleRetest(id: string) {
    try {
      const result = await api.connections.retest(id);
      if (result.success) {
        toast.success("Connection is healthy");
      } else {
        toast.error(`Test failed: ${result.error ?? "unknown error"}`);
      }
      // Refresh list to pick up new status
      const updated = await api.connections.list();
      setConnections(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retest failed");
    }
  }

  function handleCreated(conn: Connection) {
    setConnections((prev) => [conn, ...prev]);
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Connections</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Source credentials and connection health.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>Add connection</Button>
      </div>

      {/* Table */}
      {!loading && connections.length === 0 ? (
        <EmptyState onAdd={() => setDialogOpen(true)} />
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Connection
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Last tested
                </th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton />
              ) : (
                connections.map((conn) => (
                  <ConnectionRow
                    key={conn.connection_id}
                    conn={conn}
                    onRetest={handleRetest}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <AddConnectionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
