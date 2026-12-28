"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, Copy, FileDown, Loader2, X } from "lucide-react";
import type { NicheBendSopResult } from "@/lib/types";
import { formatSopAsMarkdown } from "@/lib/niche-bend/markdown";
import { slugifySopTitle } from "@/lib/niche-bend/sop-blocks";
import { cn, downloadBlob } from "@/lib/utils";
import { BendArt } from "./BendArt";
import { ChannelAnalysisSummary } from "./ChannelAnalysisSummary";
import { ChannelAvatar } from "./ChannelAvatar";

const SECTIONS: { id: string; label: string }[] = [
  { id: "channel-overview", label: "Channel overview" },
  { id: "hook-playbook", label: "Hook playbook" },
  { id: "script-structure", label: "Script structure" },
  { id: "storytelling-frameworks", label: "Storytelling frameworks" },
  { id: "retention-mechanics", label: "Retention mechanics" },
  { id: "opening-closing", label: "Opening and closing" },
  { id: "quick-reference", label: "Quick reference" },
  { id: "original-channel-analysis", label: "Original channel analysis" },
];

const GLASS = "vs-btn-glass h-10 text-sm";
const TEXT = "text-[15px] leading-6";

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  const label = SECTIONS.find((section) => section.id === id)?.label;
  return (
    <section id={id} className="scroll-mt-[calc(var(--app-nav-h)+64px)]">
      <h2 className="vs-title text-[24px] leading-none text-heading sm:text-[28px]">{label}</h2>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Block({ label, wide, children }: { label?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("vs-group min-w-0 p-4 sm:p-5", wide && "sm:col-span-2")}>
      {label && <p className="vs-label mb-2">{label}</p>}
      {children}
    </div>
  );
}

function Sub({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <p className="mb-1 text-[13px] leading-5 text-subtle">{label}</p>
      {children}
    </div>
  );
}

function Text({ children }: { children: React.ReactNode }) {
  return <p className={cn(TEXT, "text-heading")}>{children}</p>;
}

function List({ items, numbered }: { items: string[]; numbered?: boolean }) {
  const Tag = numbered ? "ol" : "ul";
  return (
    <Tag className="flex flex-col gap-2">
      {items.map((item, i) => (
        <li key={i} className={cn(TEXT, "flex gap-3 text-heading")}>
          {numbered && <span className="w-4 shrink-0 tabular-nums text-subtle">{i + 1}</span>}
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </Tag>
  );
}

export function StepSop({
  sop,
  onReset,
  saved,
  savingToggle,
  onToggleSaved,
}: {
  sop: NicheBendSopResult;
  onReset: () => void;
  saved: boolean;
  savingToggle: boolean;
  onToggleSaved: () => void;
}) {
  const { content } = sop;
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<"docx" | "pdf" | null>(null);
  const [downloadError, setDownloadError] = useState<"docx" | "pdf" | null>(null);
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id);
  const tabsRef = useRef<HTMLElement>(null);

  // Keeps the current section's tab in view as the page scrolls.
  useEffect(() => {
    const bar = tabsRef.current;
    const tab = bar?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!bar || !tab) return;
    bar.scrollTo({ left: tab.offsetLeft - bar.clientWidth / 2 + tab.offsetWidth / 2, behavior: "smooth" });
  }, [activeSection]);

  useEffect(() => {
    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    // The section under the bar: the last one whose top has passed it. Measured
    // live, since the observer only reports what changed. Above them all: the first.
    const observer = new IntersectionObserver(
      () => {
        const line = window.innerHeight * 0.3;
        const passed = elements.filter((el) => el.getBoundingClientRect().top < line);
        setActiveSection((passed[passed.length - 1] ?? elements[0]).id);
      },
      { rootMargin: "0px 0px -70% 0px", threshold: 0 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(formatSopAsMarkdown(sop));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = async (format: "docx" | "pdf") => {
    setDownloading(format);
    setDownloadError(null);
    const filename = `${slugifySopTitle(content.title)}.${format}`;
    try {
      // The two writers weigh more than the page itself: fetched on the click.
      const blob =
        format === "docx"
          ? await (await import("@/lib/niche-bend/export-docx")).buildSopDocxBlob(sop)
          : (await import("@/lib/niche-bend/export-pdf")).buildSopPdfBlob(sop);
      downloadBlob(blob, filename);
    } catch {
      setDownloadError(format);
      setTimeout(() => setDownloadError(null), 2000);
    } finally {
      setDownloading(null);
    }
  };

  const { channelOverview, retentionMechanics, openingClosingPatterns, quickReferenceCard } = content;

  return (
    <div className="animate-bend-in flex flex-col gap-8 pb-16 lg:flex-row lg:items-start lg:gap-10">
      <div className="min-w-0 flex-1 max-lg:contents">
        <header className="bend-stage flex flex-col rounded-[24px] max-lg:order-1 sm:min-h-[260px] sm:flex-row sm:items-center">
          <BendArt angle={sop.chosenBend.angle} className="mx-auto h-[170px] sm:order-last sm:mr-4 sm:h-[210px]" />
          <div className="min-w-0 flex-1 p-5 pt-0 sm:p-8 sm:pr-0">
            <h1 className="vs-title text-balance text-[34px] leading-[0.98] text-heading sm:text-[44px]">{content.title}</h1>
            <p className="mt-3 max-w-xl text-[15px] leading-6 text-body">{content.subtitle}</p>
          </div>
        </header>

        <div className="min-w-0 max-lg:order-3">
        <div className="app-subbar -mx-4 mt-4 md:-mx-5 lg:mx-0 max-lg:mt-0">
        <nav
          ref={tabsRef}
          aria-label="SOP sections"
          className="relative flex gap-1 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] md:px-5 lg:px-0"
        >
          {SECTIONS.map((section) => {
            const active = activeSection === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={active ? "location" : undefined}
                className="vs-pill-tab inline-flex shrink-0 items-center"
              >
                {section.label}
              </a>
            );
          })}
        </nav>
        </div>

        <div className="mt-5 flex flex-col gap-12">
          <Section id="channel-overview">
            <Block label="Channel">
              <Text>{channelOverview.channel}</Text>
            </Block>
            <Block label="Niche">
              <Text>{channelOverview.niche}</Text>
            </Block>
            <Block label="Narration POV">
              <Text>{channelOverview.narrationPov}</Text>
            </Block>
            <Block label="Avg length">
              <Text>{channelOverview.avgLength}</Text>
            </Block>
            <Block label="Format" wide>
              <Text>{channelOverview.format}</Text>
            </Block>
            <Block label="Recurring themes">
              <List items={channelOverview.recurringThemes} />
            </Block>
            <Block label="Your channel's moat">
              <Text>{channelOverview.yourChannelNote}</Text>
            </Block>
          </Section>

          <Section id="hook-playbook">
            {content.hookPlaybook.map((hook, i) => (
              <Block key={i} wide>
                <p className="text-balance text-lg leading-[26px] font-semibold tracking-[-0.01em] text-heading">
                  &ldquo;{hook.template}&rdquo;
                </p>
                <p className="mt-1.5 text-[13px] leading-5 text-subtle">Used in {hook.usedInVideos.join(", ")}</p>
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Sub label="Psychology">
                    <Text>{hook.psychology}</Text>
                  </Sub>
                  <Sub label="When to use">
                    <Text>{hook.whenToUse}</Text>
                  </Sub>
                </div>
                <Sub label="For your channel">
                  <List items={hook.forYourChannelExamples} />
                </Sub>
              </Block>
            ))}
          </Section>

          <Section id="script-structure">
            {content.scriptStructureBeats.map((beat, i) => (
              <Block key={i}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg leading-6 font-semibold tracking-[-0.01em] text-heading">{beat.beat}</h3>
                  <span className="shrink-0 text-[13px] tabular-nums text-subtle">{beat.timing}</span>
                </div>
                <p className={cn(TEXT, "mt-1.5 text-body")}>{beat.function}</p>
              </Block>
            ))}
          </Section>

          <Section id="storytelling-frameworks">
            {content.storytellingFrameworks.map((framework, i) => (
              <Block key={i} wide>
                <h3 className="text-lg leading-6 font-semibold tracking-[-0.01em] text-heading">{framework.name}</h3>
                <p className={cn(TEXT, "mt-1.5 text-body")}>{framework.howItWorks}</p>
                <p className="mt-1.5 text-[13px] leading-5 text-subtle">Used in {framework.usedInVideos.join(", ")}</p>
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Sub label="Steps">
                    <List items={framework.steps} numbered />
                  </Sub>
                  <div>
                    {framework.signaturePhrases.length > 0 && (
                      <Sub label="Signature phrases">
                        <List items={framework.signaturePhrases} />
                      </Sub>
                    )}
                    {framework.yourChannelMoat && (
                      <Sub label="Your channel's moat">
                        <Text>{framework.yourChannelMoat}</Text>
                      </Sub>
                    )}
                  </div>
                </div>
              </Block>
            ))}
          </Section>

          <Section id="retention-mechanics">
            <Block label="Rehook catalog" wide>
              <ul className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {retentionMechanics.rehookCatalog.map((rehook, i) => (
                  <li key={i}>
                    <Text>&ldquo;{rehook.phrase}&rdquo;</Text>
                    <p className="text-[13px] leading-5 text-subtle">{rehook.whenToUse}</p>
                  </li>
                ))}
              </ul>
            </Block>
            <Block label="Pattern interrupts">
              <List items={retentionMechanics.patternInterrupts} />
            </Block>
            <Block label="Open loops">
              <Text>{retentionMechanics.openLoopsRule}</Text>
            </Block>
            <Block label="Specificity spikes" wide>
              <Text>{retentionMechanics.specificitySpikesRule}</Text>
              <Sub label="Examples">
                <List items={retentionMechanics.specificityExamples} />
              </Sub>
            </Block>
          </Section>

          <Section id="opening-closing">
            <Block label="First 30 seconds">
              <List items={openingClosingPatterns.first30SecondsTemplate} numbered />
            </Block>
            <Block label="Hard rules">
              <List items={openingClosingPatterns.hardRules} />
            </Block>
            <Block label="How videos end">
              <Text>{openingClosingPatterns.howVideosEnd}</Text>
            </Block>
            <Block label="Signature closing phrases">
              <List items={openingClosingPatterns.signatureClosingPhrases} />
            </Block>
          </Section>

          <Section id="quick-reference">
            <Block label="Hook formulas, pick one" wide>
              <List items={quickReferenceCard.hookFormulaPicks} />
            </Block>
            <Block label="Structure">
              <Text>{quickReferenceCard.beatStructureOneLine}</Text>
            </Block>
            <Block label="Top rehooks">
              <List items={quickReferenceCard.topRehooks} />
            </Block>
            <Block label="Do">
              <ul className="flex flex-col gap-2">
                {quickReferenceCard.dos.map((item, i) => (
                  <li key={i} className={cn(TEXT, "flex gap-2.5 text-heading")}>
                    <Check className="mt-1 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Block>
            <Block label="Don't">
              <ul className="flex flex-col gap-2">
                {quickReferenceCard.donts.map((item, i) => (
                  <li key={i} className={cn(TEXT, "flex gap-2.5 text-heading")}>
                    <X className="mt-1 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Block>
          </Section>

          <section id="original-channel-analysis" className="scroll-mt-[calc(var(--app-nav-h)+64px)]">
            <h2 className="vs-title text-[24px] leading-none text-heading sm:text-[28px]">Original channel analysis</h2>
            <div className="mt-4">
              <ChannelAnalysisSummary analysis={sop.originalChannel} />
            </div>
          </section>
        </div>
        </div>
      </div>

      <aside className="vs-viewer flex w-full shrink-0 flex-col gap-3 p-3 max-lg:order-2 lg:sticky lg:top-[calc(var(--app-nav-h)+12px)] lg:w-[340px]">
        <header className="flex items-center gap-3 p-1">
          <ChannelAvatar
            name={sop.originalChannel.channelName}
            avatarUrl={sop.originalChannel.avatarUrl}
            platform={sop.originalChannel.platform}
            size={40}
          />
          <div className="min-w-0">
            <p className="truncate text-sm leading-5 font-medium text-heading">{sop.originalChannel.channelName}</p>
            <p className="text-xs leading-4 text-subtle">Scripting SOP bent from this channel</p>
          </div>
        </header>

        <p className="vs-group p-4 text-[15px] leading-6 text-heading">{content.onelinePromise}</p>

        <div className="flex flex-col gap-2">
          <button type="button" onClick={handleCopyMarkdown} className="vs-btn h-11 w-full text-sm">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy Markdown"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            {(["docx", "pdf"] as const).map((format) => (
              <button
                key={format}
                type="button"
                disabled={downloading !== null}
                onClick={() => handleDownload(format)}
                className={cn(GLASS, "w-full", downloadError === format && "text-danger!")}
              >
                {downloading === format ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                {downloadError === format ? "Failed" : format.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" onClick={onToggleSaved} disabled={savingToggle} className={cn(GLASS, "w-full")}>
            {savingToggle ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {saved ? "Saved to library" : "Save to my library"}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-9 cursor-pointer text-[13px] font-medium text-subtle transition-colors hover:text-heading"
          >
            Bend another channel
          </button>
        </div>
      </aside>
    </div>
  );
}
