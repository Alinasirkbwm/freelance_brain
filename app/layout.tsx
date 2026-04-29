import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/Toaster";

export const metadata: Metadata = {
  title: "FreelanceBrain — AI memory for freelancers",
  description: "Never forget a client detail again. Your AI-powered second brain."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
