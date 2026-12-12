import type { Metadata } from "next";
import { Caveat, Geist, Inter_Tight } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const interTight = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight" });

const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const metadata: Metadata = {
  title: "ChooseYourCreator — Brand deals, done properly",
  description:
    "Post campaigns or apply to them, sign a written agreement, chat, deliver and review in one place. Join the waitlist.",
  openGraph: {
    title: "Stop running brand deals out of your DMs",
    description: "Where brands and creators find each other and put the deal in writing. Join the waitlist.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${interTight.variable} ${caveat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
