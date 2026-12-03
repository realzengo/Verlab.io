"use client";

import { useState } from "react";
import type { ApiEndpointHealth } from "@/lib/types";
import { DetailDialog } from "@/components/admin/DetailDialog";
import { endpointDetail, endpointStatus as statusBadge } from "@/components/admin/details";
import { Badge } from "@/components/ui/Badge";
import { Table, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/Table";
import { Panel } from "@/components/admin/Panel";
import { cn } from "@/lib/utils";

export function EndpointHealthTable({ rows }: { rows: ApiEndpointHealth[] }) {
  // A quiet in-cell bar puts each p95 against the slowest one today, so the
  // outliers read before the numbers do.
  const maxP95 = Math.max(1, ...rows.map((r) => r.p95Ms));
  const [selected, setSelected] = useState<ApiEndpointHealth | null>(null);

  return (
    <Panel className="nest-r-14 nest-b-1" title="API & MCP endpoints" description="Calls, latency and error rate per endpoint, today" flush>
      {rows.length === 0 ? (
        <p className="border-t border-hairline px-5 py-12 text-center text-[13px] text-subtle">
          Instrumentation is live. Per-endpoint latency and error rates appear once traffic reaches the tracked routes.
        </p>
      ) : (
        <Table className="rounded-nested-14">
          <TableHead>
            <TableRow>
              <TableHeaderCell className="pl-5">Endpoint</TableHeaderCell>
              <TableHeaderCell>Method</TableHeaderCell>
              <TableHeaderCell className="text-right">Calls</TableHeaderCell>
              <TableHeaderCell className="text-right">p50</TableHeaderCell>
              <TableHeaderCell className="w-[180px]">p95</TableHeaderCell>
              <TableHeaderCell className="text-right">Errors</TableHeaderCell>
              <TableHeaderCell className="pr-5">Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <tbody>
            {rows.map((row) => {
              const status = statusBadge(row.errorRatePct);
              return (
                <TableRow key={`${row.endpoint}::${row.method}`} onClick={() => setSelected(row)} className="cursor-pointer">
                  <TableCell className="whitespace-nowrap pl-5 font-mono text-xs text-heading">
                    <button type="button" className="rounded outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40">
                      {row.endpoint}
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="rounded bg-(--admin-fill-strong) px-1.5 py-0.5 font-mono text-[11px] font-medium text-body">
                      {row.method}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-body">{row.callsToday.toLocaleString("en-US")}</TableCell>
                  <TableCell className="text-right tabular-nums text-body">{row.p50Ms}ms</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-(--admin-fill)">
                        <div
                          className="h-full rounded-full bg-(--viz-1)"
                          style={{ width: `${(row.p95Ms / maxP95) * 100}%` }}
                        />
                      </div>
                      <span className="w-14 shrink-0 text-right tabular-nums text-body">{row.p95Ms}ms</span>
                    </div>
                  </TableCell>
                  <TableCell
                    className={cn("text-right tabular-nums", row.errorRatePct > 0 ? "font-medium text-danger" : "text-body")}
                  >
                    {row.errorRatePct}%
                  </TableCell>
                  <TableCell className="pr-5">
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </tbody>
        </Table>
      )}
      <DetailDialog
        spec={selected && endpointDetail(selected)}
        onClose={() => setSelected(null)}
      />
    </Panel>
  );
}
