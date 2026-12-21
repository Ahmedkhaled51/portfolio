import { Inter, Literata } from "next/font/google";

/** UI and headings. */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** Long-form reading: storybook pages, journal posts. */
export const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});
