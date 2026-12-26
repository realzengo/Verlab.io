import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { Footer } from "@/components/landing/Footer";
import { McpConnectPage } from "@/components/mcp/McpConnectPage";

export const metadata: Metadata = {
  title: "MCP, Verlab AI",
  description:
    "Connect Verlab to Claude and ChatGPT over MCP. Find niches, analyze creators, write scripts, and make voiceovers, images, videos and clips straight from your assistant.",
};

export default function McpPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Nav />
      <main className="flex-1 px-4 pt-[72px] md:px-5">
        <McpConnectPage inApp={false} />
      </main>
      <Footer />
    </div>
  );
}
