export const THEME_COOKIE = "stockmind-tema";
export const themes = {
  acik: { label: "Açık", help: "Beyaz zemin" },
  koyu: { label: "Koyu", help: "Loş ortam için" },
  sistem: { label: "Otomatik", help: "Bilgisayarınızın ayarı" },
};
export type Theme = keyof typeof themes;

/** The cookie comes from the browser, so anything unknown means light. */
export const parseTheme = (value: unknown): Theme =>
  typeof value === "string" && Object.hasOwn(themes, value)
    ? (value as Theme)
    : "acik";
