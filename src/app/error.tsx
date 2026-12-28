"use client";

import type { ComponentProps } from "react";
import { PageError } from "@/components/layout/page-error";

export default function ErrorPage(props: ComponentProps<typeof PageError>) {
  return (
    <main className="auth-page">
      <PageError {...props} />
    </main>
  );
}
