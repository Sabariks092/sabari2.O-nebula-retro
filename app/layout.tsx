import type { Viewport } from "next";
import { Funnel_Display, JetBrains_Mono, Jersey_25 } from "next/font/google";
import { THEME_INIT_SCRIPT } from "@/components/theme/theme";

const sans = Funnel_Display({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

// Retro Pixel theme font (single weight)
const retro = Jersey_25({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-retro",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#030412",
  colorScheme: "dark",
};

/** Shared shell. The public site lives in app/(site), the admin panel in app/admin. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${retro.variable}`}
      data-theme="nebula" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
