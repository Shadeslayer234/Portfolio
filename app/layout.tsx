import type { Metadata, Viewport } from "next";
import { Anton, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const inter = Inter({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ weight: "500", subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Praveen Weerabahu — Film Set",
  description:
    "Portfolio of Praveen Weerabahu, full-stack developer: React, Next.js, Three.js and Unity. Scenewright Labs, X-Planner, Ignitive Labs Island, Cineshot and CanvasUI.",
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
