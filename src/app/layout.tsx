import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MLAZEMA MARKET | Votre supermarché en ligne",
  description: "Alimentation générale et livraison en Grande Comore.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
