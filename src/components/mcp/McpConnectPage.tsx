"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, Check, Copy, Plus } from "lucide-react";
import { MCP_PATH } from "@/components/mcp/McpConnectSection";
import { ASSISTANTS, McpExperience, type AssistantId } from "@/components/mcp/McpExperience";
import { MCP_FAQ_ITEMS } from "@/lib/mock/faq";

const MCP_URL_FALLBACK = `https://verlab.io${MCP_PATH}`;

function StepColumn({
  number,
  title,
  children,
  action,
}: {
  number: string;
  title: string;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <li className="flex flex-col rounded-[24px] p-6 shadow-[inset_0_0_0_1px_var(--vs-line-soft)] [background-image:var(--vs-step)] sm:p-7">
      <span className="vs-edge flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-heading">{number}</span>
      <h3 className="mt-6 text-xl font-semibold tracking-[-0.03em] text-heading">{title}</h3>
      <p className="mt-2 text-[15px] leading-6 text-subtle">{children}</p>
      <div className="mt-auto pt-7">{action}</div>
    </li>
  );
}

/** The MCP page, in the app (`inApp`) and on the public site. */
export function McpConnectPage({ inApp = true }: { inApp?: boolean } = {}) {
  const [assistantId, setAssistantId] = useState<AssistantId>("claude");
  const [copied, setCopied] = useState(false);
  // Starts as the generic fallback (matching SSR, since there's no window on
  // the server) and swaps to the real origin right after mount.
  const [url, setUrl] = useState(MCP_URL_FALLBACK);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from window.location, not a derived/external sync
    setUrl(`${window.location.origin}${MCP_PATH}`);
  }, []);

  const assistant = ASSISTANTS[assistantId];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access denied -- the link stays visible to copy by hand.
    }
  };

  return (
    <div className="w-full pb-10">
      <McpExperience
        assistant={assistantId}
        onAssistantChange={setAssistantId}
        connect={
          <>
            <ol className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <StepColumn
          number="1"
          title="Grab your server link"
          action={
            <div className="flex items-center gap-2 rounded-xl border border-hairline bg-(--app-fill) p-1.5 pl-3.5">
              {/* Scheme dropped for display so the path stays visible; Copy still
                  copies the full https:// URL. */}
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-heading">
                {url.replace(/^https?:\/\//, "")}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 vs-edge rounded-lg px-2.5 text-xs font-medium text-heading"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5 text-subtle" />}
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          }
        >
          This is Verlab&apos;s MCP address. Copy it and keep it handy for the next step.
        </StepColumn>

        <StepColumn
          number="2"
          title={`Add it to ${assistant.label}`}
          action={
            <a
              href={assistant.connectorsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="vs-btn group h-11 rounded-xl pl-5 pr-4 text-sm"
            >
              Open {assistant.label} connectors
              <ArrowUpRight className="h-4 w-4 opacity-60 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          }
        >
          In {assistant.label}&apos;s connector settings, add a new connector called{" "}
          <span className="font-medium text-heading">Verlab</span> and paste the link in.
        </StepColumn>

        <StepColumn
          number="3"
          title="Approve and start creating"
          action={
            // A quiet preview of the first prompt, styled as a chat composer.
            <div className="flex items-center gap-3 rounded-xl border border-hairline bg-(--vs-panel) p-1.5 pl-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <span className="min-w-0 flex-1 truncate text-[13px] text-subtle">
                Script a 30s TikTok about cold plunges
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B0D12] text-white dark:bg-white dark:text-[#0B0D12]">
                <ArrowUp className="h-4 w-4" />
              </span>
            </div>
          }
        >
          Sign in with your Verlab account when {assistant.label} asks to connect. Your first video is{" "}
          <span className="font-medium text-heading">one prompt away</span>.
        </StepColumn>
            </ol>
            {inApp && (
              <p className="mt-6 text-center text-sm text-subtle">
                Already connected?{" "}
                <Link href="/settings/mcp" className="font-medium text-heading underline-offset-4 hover:underline">
                  Manage access in Settings
                </Link>
              </p>
            )}
          </>
        }
      />

      <section className="mx-auto mt-20 w-full max-w-[820px] lg:mt-28">
        <h2 className="text-center text-[30px] font-semibold tracking-[-0.045em] text-heading sm:text-[42px]">MCP questions</h2>
        <div className="mt-6 divide-y divide-(--vs-line-soft)">
          {MCP_FAQ_ITEMS.map((item) => (
            <details key={item.id} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] font-medium tracking-[-0.02em] text-heading outline-none focus-visible:text-primary [&::-webkit-details-marker]:hidden">
                {item.question}
                <Plus className="h-5 w-5 shrink-0 text-subtle transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="pb-6 text-[15px] leading-6 text-body">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
