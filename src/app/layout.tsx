import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Caveat, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { MotionProvider } from "@/components/providers/motion-provider";
import { Toaster } from "@/components/ui/sonner";
import { getThemeStyleVars } from "@/config/theme";
import "./globals.css";

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hand",
});

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-body",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "iNotes — Visual Revision Notebook",
  description:
    "Personal handwritten-style study notes and live boxes-and-arrows diagrams in your own words.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      style={getThemeStyleVars()}
      className={`${caveat.variable} ${atkinson.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="bg-field-grid text-foreground font-sans min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
        <Toaster theme="light" />
        <Analytics />
      </body>
    </html>
  );
}
