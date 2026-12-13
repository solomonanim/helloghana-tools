import type { Metadata, Viewport } from "next";
import {
  Inter,
  Roboto,
  Open_Sans,
  Lato,
  Montserrat,
  Poppins,
  Playfair_Display,
  Merriweather,
  Newsreader,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const roboto = Roboto({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font-roboto" });
const openSans = Open_Sans({ subsets: ["latin"], variable: "--font-open-sans" });
const lato = Lato({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-lato" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const poppins = Poppins({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-poppins" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });
const merriweather = Merriweather({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-merriweather" });
const newsreader = Newsreader({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-newsreader" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

const fontVariables = [
  inter.variable,
  roboto.variable,
  openSans.variable,
  lato.variable,
  montserrat.variable,
  poppins.variable,
  playfair.variable,
  merriweather.variable,
  newsreader.variable,
  jetbrainsMono.variable,
].join(" ");

export const metadata: Metadata = {
  title: "Hello Ghana Tools — All-in-One Productivity & Studio Suite",
  description:
    "Your all-in-one productivity, studio, and campus toolkit: mark scripts, edit DOCX/PDFs, spreadsheets, slides, graphics, and videos.",
  manifest: "/manifest.json",
  icons: {
    icon: "/Toolx%20%20-%20HelloGhana%20-%20Logo.svg",
    shortcut: "/Toolx%20%20-%20HelloGhana%20-%20Logo.svg",
    apple: "/Toolx%20%20-%20HelloGhana%20-%20Logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="antialiased selection:bg-blue-100 selection:text-blue-900 dark:selection:bg-blue-900/50 dark:selection:text-blue-100">
        {children}
      </body>
    </html>
  );
}
