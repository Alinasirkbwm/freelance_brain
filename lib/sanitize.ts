// Strip HTML tags and limit text length
export function sanitizeText(input: string, maxLength = 10000): string {
  return input
    .replace(/<[^>]*>/g, "")       // strip HTML
    .replace(/javascript:/gi, "")  // remove js: protocol
    .trim()
    .slice(0, maxLength);
}
