import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kisan AI",
  description: "Satellite monitoring and crop health intelligence for Indian farms"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
