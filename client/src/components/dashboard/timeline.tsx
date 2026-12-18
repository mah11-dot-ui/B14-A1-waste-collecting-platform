"use client";

import { Check, CircleDot, XCircle } from "lucide-react";
import type { CollectionRequest, RequestStatus } from "@/lib/types";
import { cn, formatDate, STATUS_LABELS } from "@/lib/utils";

const FLOW: RequestStatus[] = ["REQUESTED", "APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];

const STEP_LABELS: Record<string, string> = {
  REQUESTED: "Request submitted",
  APPROVED: "Approved & operator assigned",
  SCHEDULED: "Pickup scheduled",
  COLLECTED: "Waste collected & weighed",
  AWAITING_PAYMENT: "Final fee ready",
  PAID: "Payment confirmed",
  COMPLETED: "Recycling completed",
};

function eventDates(request: CollectionRequest): Partial<Record<RequestStatus, string | undefined>> {
  return {
    REQUESTED: request.createdAt,
    APPROVED: request.approvedAt,
    SCHEDULED: request.scheduledAt,
    COLLECTED: request.collectedAt,
    AWAITING_PAYMENT: request.collectedAt,
    PAID: request.paidAt,
    COMPLETED: request.completedAt,
  };
}

export function StatusTimeline({ request }: { request: CollectionRequest }) {
  const dates = eventDates(request);
  const special = request.status === "REJECTED" || request.status === "CANCELLED";
  const currentIndex = FLOW.indexOf(request.status);

  if (special) {
    const rejected = request.status === "REJECTED";
    return (
      <div className={cn("flex items-start gap-3 rounded-2xl p-4 ring-1 ring-inset", rejected ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-stone-100 text-stone-600 ring-stone-200")}>
        <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="text-sm font-bold">{rejected ? "Request rejected" : "Request cancelled"}</p>
          <p className="mt-0.5 text-xs leading-relaxed">
            {rejected
              ? request.rejectionReason || "The administrator rejected this request."
              : request.cancelReason || "This request was cancelled before collection."}
          </p>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-wide opacity-70">{formatDate(rejected ? request.rejectedAt : request.cancelledAt, true)}</p>
        </div>
      </div>
    );
  }

  return (
    <ol className="relative space-y-0">
      {FLOW.map((status, i) => {
        const done = i < currentIndex || request.status === "COMPLETED";
        const active = i === currentIndex && request.status !== "COMPLETED";
        return (
          <li key={status} className="relative flex gap-3.5 pb-5 last:pb-0">
            {i < FLOW.length - 1 && (
              <span className={cn("absolute left-[11px] top-6 h-full w-0.5", done ? "bg-moss/50" : "bg-line")} aria-hidden />
            )}
            <span
              className={cn(
                "relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-4 ring-white",
                done ? "bg-moss text-white" : active ? "bg-lime text-forest" : "bg-stone-200 text-stone-400"
              )}
            >
              {done ? <Check className="h-3 w-3" /> : active ? <CircleDot className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn("text-[13px] font-semibold", active ? "text-forest" : done ? "text-ink" : "text-stone-400")}>{STEP_LABELS[status]}</p>
              <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                {dates[status] ? formatDate(dates[status], true) : active ? STATUS_LABELS[request.status] : "Pending"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
