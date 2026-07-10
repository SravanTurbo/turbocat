"use client";

import { SOURCES, type SourceMeta } from "@/lib/sources";
import { cn } from "@/lib/utils";

interface SourcePickerProps {
  selected: string | null;
  onSelect: (source: SourceMeta) => void;
}

export function SourcePicker({ selected, onSelect }: SourcePickerProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Choose the data source you want to connect.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {SOURCES.map((source) => (
          <button
            key={source.id}
            type="button"
            onClick={() => onSelect(source)}
            className={cn(
              "flex flex-col items-start gap-1 rounded-lg border p-4 text-left transition-all hover:border-primary/60 hover:bg-muted/50",
              selected === source.id
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "border-border"
            )}
          >
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {source.category}
            </span>
            <span className="font-semibold text-sm">{source.name}</span>
            <span className="text-xs text-muted-foreground leading-snug">
              {source.description}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
