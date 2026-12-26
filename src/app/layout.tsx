import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { FluidCursor } from "@/components/layout/fluid-cursor";
import { Intro } from "@/components/layout/intro";
import { MusicPlayer } from "@/components/layout/music/player";
import { ScrollThumb } from "@/components/layout/scroll-thumb";
import { SiteHeader } from "@/components/layout/site-header";
import { IntroProvider } from "@/components/providers/intro-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { site } from "@/config/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#e4e2dd",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body>
        <IntroProvider>
          <SmoothScroll>
            <Intro />
            <SiteHeader />
            <MusicPlayer />
            <ScrollThumb />
            <FluidCursor />
            {children}
          </SmoothScroll>
        </IntroProvider>
      </body>
    </html>
  );
}
