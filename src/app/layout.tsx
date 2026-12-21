import type { Metadata } from "next";
import { inter, literata } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ahmed Khaled · Junior AI Engineer",
  description: "Turning Data into Decisions. Building AI for a Smarter Future.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${literata.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
