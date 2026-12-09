function isImageSource(value: string): boolean {
  const source = value.trim();
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(source)) return true;
  if (source.startsWith("/") && !source.startsWith("//")) return true;

  try {
    const url = new URL(source);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function parseImagens(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(isImageSource);
  }
  if (typeof value !== "string" || value.trim().length === 0) return [];

  const source = value.trim();
  if (isImageSource(source)) return [source];

  try {
    const parsed: unknown = JSON.parse(source);
    if (Array.isArray(parsed)) return parseImagens(parsed);
    if (typeof parsed === "string" && parsed !== source) return parseImagens(parsed);
  } catch {
    return [];
  }
  return [];
}
