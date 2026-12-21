/**
 * Delivery URL. Cloudinary images get `f_auto,q_auto` (+ width) transformations (spec §15);
 * PDFs, local fake-storage files and anything else are returned unchanged.
 */
export function mediaUrl(url: string, { width }: { width?: number } = {}): string {
  const marker = "/image/upload/";
  if (!url.startsWith("https://res.cloudinary.com/") || !url.includes(marker)) return url;
  const transform = ["f_auto", "q_auto", width ? `w_${Math.round(width)}` : null].filter(Boolean).join(",");
  return url.replace(marker, `${marker}${transform}/`);
}
