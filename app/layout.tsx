import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cafeplaner",
  description: "Schichtplanung für dein Café",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body
        className="antialiased"
      >
        {children}
      </body>
    </html>
  );
}