import { Badge } from "@/components/ui/badge";
import type { ConnectionStatus } from "@/lib/api";

const CONFIG: Record<
  ConnectionStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  active: { label: "Active", variant: "default" },
  failed: { label: "Failed", variant: "destructive" },
  untested: { label: "Untested", variant: "secondary" },
};

export function StatusBadge({ status }: { status: ConnectionStatus }) {
  const { label, variant } = CONFIG[status];
  return <Badge variant={variant}>{label}</Badge>;
}
