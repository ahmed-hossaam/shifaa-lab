export function normalizeArabic(value: string): string {
  return value
    .normalize("NFC")
    .replace(
      /[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("ar");
}
