import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Ecosystem Intelligence",
  description:
    "Daily digest of the LLM research and model-release ecosystem — ArXiv papers and Hugging Face models, clustered and summarized.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased dark:bg-ink dark:text-paper">
        {children}
      </body>
    </html>
  );
}
