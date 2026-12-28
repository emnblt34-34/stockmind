export type IconName =
  | "panel"
  | "box"
  | "arrows"
  | "chart"
  | "menu"
  | "close"
  | "info"
  | "download";

const paths: Record<IconName, string> = {
  panel: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  box: "m12 3 9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5",
  arrows: "M4 7h15m-4-4 4 4-4 4 M20 17H5m4-4-4 4 4 4",
  chart: "M4 3v17h17 M8 15l4-5 4 2 5-7",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  close: "m6 6 12 12 M18 6 6 18",
  download: "M12 3v12 M7 10l5 5 5-5 M4 20h16",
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
