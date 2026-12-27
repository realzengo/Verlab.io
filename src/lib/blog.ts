import { CREATE_POSTS } from "@/content/blog/create";
import { EARN_POSTS } from "@/content/blog/earn";
import { GROW_POSTS } from "@/content/blog/grow";
import { START_POSTS } from "@/content/blog/start";
import type { BlogPost } from "@/content/blog/types";

export const BLOG_POSTS: BlogPost[] = [...START_POSTS, ...EARN_POSTS, ...CREATE_POSTS, ...GROW_POSTS];

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

export const coverOf = (post: BlogPost) => `/images/blog/${post.slug}.jpg`;

/** The same category first, then the rest in order. */
export function relatedPosts(post: BlogPost, count = 3): BlogPost[] {
  const others = BLOG_POSTS.filter((other) => other.slug !== post.slug);
  return [...others.filter((other) => other.category === post.category), ...others.filter((other) => other.category !== post.category)].slice(0, count);
}

export function readingMinutes(post: BlogPost): number {
  const words = [post.body, ...post.faq.flatMap((item) => [item.q, item.a])].join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

// ---------------------------------------------------------------------------
// The articles' small markup
// ---------------------------------------------------------------------------

export type Block =
  | { kind: "h2" | "h3"; text: string; id: string }
  | { kind: "p" | "note"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "pictures"; files: string[]; caption: string }
  | { kind: "steps"; items: { label: string; text: string }[] }
  | { kind: "bars"; title: string; items: { label: string; value: number; shown: string }[] }
  | { kind: "tool"; tool: string; label: string };

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const cells = (line: string) =>
  line
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

export function parseBody(body: string): Block[] {
  const lines = body.split("\n").map((line) => line.trim());
  const blocks: Block[] = [];
  let i = 0;
  /** The run of lines from here that match, read off the page. */
  const take = (test: (line: string) => boolean): string[] => {
    const from = i;
    while (i < lines.length && test(lines[i])) i++;
    return lines.slice(from, i);
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line) {
      i++;
    } else if (/^#{2,3} /.test(line)) {
      const text = line.replace(/^#+ /, "");
      blocks.push({ kind: line.startsWith("### ") ? "h3" : "h2", text, id: slugify(text) });
      i++;
    } else if (/^[-*] /.test(line)) {
      blocks.push({ kind: "ul", items: take((l) => /^[-*] /.test(l)).map((l) => l.slice(2)) });
    } else if (/^\d+\. /.test(line)) {
      blocks.push({ kind: "ol", items: take((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, "")) });
    } else if (line.startsWith("|")) {
      const [head, , ...rows] = take((l) => l.startsWith("|")).map(cells);
      blocks.push({ kind: "table", head, rows });
    } else if (line.startsWith(">")) {
      blocks.push({ kind: "note", text: take((l) => l.startsWith(">")).map((l) => l.replace(/^>\s?/, "")).join(" ") });
    } else if (line.startsWith("%% ")) {
      i++;
      const title = line.slice(3).trim();
      const rows = take((l) => l !== "" && l.includes(":"));
      if (title.startsWith("bars")) {
        blocks.push({
          kind: "bars",
          title: title.slice(4).trim(),
          items: rows.map((row) => {
            const [label, value, ...shown] = row.split(":").map((part) => part.trim());
            return { label, value: Number(value), shown: shown.join(":") || value };
          }),
        });
      } else {
        blocks.push({
          kind: "steps",
          items: rows.map((row) => {
            const at = row.indexOf(":");
            return { label: row.slice(0, at).trim(), text: row.slice(at + 1).trim() };
          }),
        });
      }
    } else if (/^!\[.*\|.*\]$/.test(line)) {
      const [files, caption] = line.slice(2, -1).split("|");
      blocks.push({ kind: "pictures", files: files.split(",").map((file) => file.trim()), caption: caption.trim() });
      i++;
    } else if (/^\[\[tool:.*\]\]$/.test(line)) {
      const [tool, label] = line.slice(7, -2).split("|");
      blocks.push({ kind: "tool", tool, label });
      i++;
    } else {
      blocks.push({ kind: "p", text: line });
      i++;
    }
  }
  return blocks;
}
