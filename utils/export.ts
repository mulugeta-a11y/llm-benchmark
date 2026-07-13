/** Share / copy / print helpers for comparisons. */

export function buildCompareUrl(ids: string[]): string {
  if (typeof window === "undefined") return `/compare?models=${ids.join(",")}`;
  const url = new URL("/compare", window.location.origin);
  url.searchParams.set("models", ids.join(","));
  return url.toString();
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Downloads the current comparison as PDF via the browser's print-to-PDF.
 * A print stylesheet scopes output to the comparison area.
 */
export function printAsPdf(): void {
  window.print();
}
