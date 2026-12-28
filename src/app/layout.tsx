import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { FluidCursor } from "@/components/layout/fluid-cursor";
import { SiteFooter } from "@/components/layout/footer";
import { Intro } from "@/components/layout/intro";
import { MusicPlayer } from "@/components/layout/music/player";
import { PageTurnProvider } from "@/components/layout/page-turn";
import { PhoneMenu } from "@/components/layout/phone-menu";
import { ScrollThumb } from "@/components/layout/scroll-thumb";
import { SiteHeader } from "@/components/layout/site-header";
import { IntroProvider } from "@/components/providers/intro-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { socials } from "@/config/socials";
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
            <PageTurnProvider>
              <div id="top" className="absolute top-0" />
              <Intro />
              <SiteHeader />
              <PhoneMenu />
              <MusicPlayer />
              <ScrollThumb />
              <FluidCursor />
              {children}
              <SiteFooter socials={socials} />
            </PageTurnProvider>
          </SmoothScroll>
        </IntroProvider>
      </body>
    </html>
  );
}
