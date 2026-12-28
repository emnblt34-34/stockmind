"use client";

import Link, { useLinkStatus } from "next/link";
import { type Period, periods } from "@/lib/dashboard/view";

/** The old figures stay until the new ones arrive; this says they are coming. */
function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span role="status" className={pending ? "period-pending" : "sr-only"}>
      {pending ? "Yükleniyor…" : ""}
    </span>
  );
}

export function PeriodChoice({ period }: { period: Period }) {
  return (
    <nav aria-label="Panel dönemi" className="period-choice">
      {periods.map((days) => (
        <Link
          key={days}
          href={days === periods[0] ? "/" : `/?donem=${days}`}
          prefetch={false}
          scroll={false}
          aria-current={days === period ? "true" : undefined}
          className={`button button-${days === period ? "primary" : "secondary"}`}
        >
          Son {days} gün
          <Pending />
        </Link>
      ))}
    </nav>
  );
}
