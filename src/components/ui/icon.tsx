export type IconName =
  | "panel"
  | "box"
  | "arrows"
  | "chart"
  | "menu"
  | "close"
  | "info"
  | "download"
  | "scan"
  | "check"
  | "cart"
  | "truck"
  | "report"
  | "settings"
  | "help"
  | "search"
  | "plus"
  | "print"
  | "money";

const paths: Record<IconName, string> = {
  panel: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  box: "m12 3 9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5",
  arrows: "M4 7h15m-4-4 4 4-4 4 M20 17H5m4-4-4 4 4 4",
  chart: "M4 3v17h17 M8 15l4-5 4 2 5-7",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  close: "m6 6 12 12 M18 6 6 18",
  download: "M12 3v12 M7 10l5 5 5-5 M4 20h16",
  scan: "M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M8 8v8 M12 8v8 M16 8v8",
  check:
    "M9 4h6v3H9z M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3 M9 14l2 2 4-4",
  cart: "M3 4h2l2.4 11h10.2L20 7H6 M9 20h.01 M17 20h.01",
  truck:
    "M3 6h11v10H3z M14 10h4l3 3v3h-7z M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  report: "M6 3h9l4 4v14H6z M15 3v4h4 M9 12h6 M9 16h6",
  settings:
    "M4 7h9 M17 7h3 M4 17h3 M11 17h9 M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  help: "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  search: "M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15.5 15.5 20 20",
  plus: "M12 5v14 M5 12h14",
  print: "M7 8V3h10v5 M7 17H4V9h16v8h-3 M7 14h10v7H7z",
  money:
    "M3 6h18v12H3z M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M6.5 12h.01 M17.5 12h.01",
  info: "M12 8h.01 M12 11v6 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
};

export function Icon({
  name,
  className = "",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
