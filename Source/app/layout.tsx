import type { Metadata } from "next";
import "./globals.css";
import "./v6.css";
import "./v81.css";
import "./v82.css";

export const metadata: Metadata = {
  title: "UNBLAK — Made on Earth",
  description: "Independent luxury streetwear and collectible design. Explore the UNBLAK collection and Museum. Made on Earth.",
  icons: { icon: "/favicon.svg" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN"><body>{children}</body></html>;
}
