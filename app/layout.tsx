import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { TaskProfileProvider } from "@/hooks/use-task-profile";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { models, lastUpdated } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Agentic Model Explorer",
    template: "%s · Agentic Model Explorer",
  },
  description: `Compare ${models.length} AI models on tool calling, reliability, speed, cost and deployment footprint. Updated ${lastUpdated}.`,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <TaskProfileProvider>
            <TooltipProvider delayDuration={150}>
              <div className="flex min-h-screen flex-col">
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
              </div>
            </TooltipProvider>
          </TaskProfileProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
