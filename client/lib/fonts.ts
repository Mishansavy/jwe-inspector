import { IBM_Plex_Sans, JetBrains_Mono, Newsreader } from "next/font/google";

export const headingFont = Newsreader({ subsets: ["latin"], variable: "--font-heading", display: "swap", adjustFontFallback: false });
export const bodyFont = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-body", display: "swap" });
export const monoFont = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
