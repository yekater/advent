import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Adviento",
  description:
    "Una pequeña historia de invierno, hecha con cariño.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
