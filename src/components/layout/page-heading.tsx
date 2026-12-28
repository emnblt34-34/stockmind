import type { ReactNode } from "react";

export function PageHeading({
  title,
  description,
  guide,
  children,
}: {
  title: string;
  description: string;
  /** Short steps for somebody who opens this page for the first time. */
  guide?: string[];
  /** The main actions of the page. */
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div className="page-heading-row">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {children && <div className="heading-actions">{children}</div>}
      </div>
      {guide && (
        <details className="page-guide">
          <summary>Bu sayfa nasıl kullanılır?</summary>
          <ol>
            {guide.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
