"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useState, useTransition } from "react";
import type { BatchState } from "@/lib/batches/input";
import { UNKNOWN_RESULT } from "@/lib/movements/input";

/**
 * Sends one form with several products. The id of an attempt stays the same
 * until the server settled it, so sending it again cannot count twice.
 */
export function useSubmit<Payload extends { requestId: string }>(
  action: (payload: Payload) => Promise<BatchState>,
  requestId: string,
) {
  const [state, setState] = useState<BatchState>({
    ok: false,
    message: "",
    lineErrors: {},
    requestId,
  });
  const [pending, start] = useTransition();
  const submit = (payload: Omit<Payload, "requestId">, onSaved?: () => void) =>
    start(async () => {
      let next: BatchState;
      try {
        next = await action({
          ...payload,
          requestId: state.requestId,
        } as Payload);
      } catch (error) {
        // Redirects also arrive here as errors.
        unstable_rethrow(error);
        // The answer was lost, not necessarily the work: keep the same id.
        next = { ...state, ok: false, message: UNKNOWN_RESULT, lineErrors: {} };
      }
      startTransition(() => {
        setState(next);
        if (next.ok) onSaved?.();
      });
    });
  return { state, pending, submit };
}
