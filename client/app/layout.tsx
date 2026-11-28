import "./globals.css";
import { bodyFont, headingFont, monoFont } from "@/lib/fonts";

export const metadata = { title: "JWE inspector" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable} ${monoFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
