"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CashRange } from "@/lib/date-range";

const RANGE_LABELS: Record<CashRange, string> = {
  today: "Hoy",
  week: "Esta semana",
  month: "Este mes",
  custom: "Rango personalizado",
};

export function CashFilters({ range, from, to }: { range: CashRange; from?: string; to?: string }) {
  const router = useRouter();
  const [localRange, setLocalRange] = useState<CashRange>(range);
  const [localFrom, setLocalFrom] = useState(from ?? "");
  const [localTo, setLocalTo] = useState(to ?? "");

  const apply = (nextRange: CashRange, nextFrom = localFrom, nextTo = localTo) => {
    const params = new URLSearchParams({ range: nextRange });
    if (nextRange === "custom") {
      if (nextFrom) params.set("from", nextFrom);
      if (nextTo) params.set("to", nextTo);
    }
    router.push(`/cash?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Select
        value={localRange}
        onValueChange={(value) => {
          const next = value as CashRange;
          setLocalRange(next);
          if (next !== "custom") {
            apply(next);
          }
        }}
      >
        <SelectTrigger className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.entries(RANGE_LABELS) as [CashRange, string][]).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {localRange === "custom" && (
        <>
          <Input type="date" value={localFrom} onChange={(event) => setLocalFrom(event.target.value)} className="w-40" />
          <Input type="date" value={localTo} onChange={(event) => setLocalTo(event.target.value)} className="w-40" />
          <Button type="button" onClick={() => apply("custom")}>
            Aplicar
          </Button>
        </>
      )}
    </div>
  );
}
