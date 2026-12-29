import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "8TheCEO — Founder Operating System", description: "Your AI CEO, workspace and operating system." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
