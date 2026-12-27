import type { Metadata } from "next";
import { BlogGrid } from "@/components/blog/BlogGrid";
import { PostCard } from "@/components/blog/PostCard";
import { PageShell } from "@/components/landing/site/PageShell";
import { BLOG_POSTS } from "@/lib/blog";

const TITLE = "Blog: faceless channels, AI video and monetization | Verlab";
const DESCRIPTION = "Guides for faceless creators: finding a niche, writing hooks, making AI videos and voices, and what YouTube and TikTok really pay in 2027.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://verlab.io/blog" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://verlab.io/blog", type: "website" },
};

export default function BlogPage() {
  const first = BLOG_POSTS.find((post) => post.slug === "youtube-partner-program-changes-2027") ?? BLOG_POSTS[0];
  const rest = BLOG_POSTS.filter((post) => post !== first);
  return (
    <PageShell light title="The faceless" accent="creator's guide" text="What to make, how to make it and what it pays. Written from real numbers and the platforms' own rules.">
      <div className="mx-auto w-full max-w-[1328px] px-4 pb-24 pt-4 sm:px-6 sm:pb-32">
        <PostCard post={first} big heading="h2" />
        <h2 className="st-title mb-6 mt-20 text-[28px] text-heading sm:mt-28 sm:text-[36px]">All guides</h2>
        <BlogGrid cards={rest.map((post) => ({ slug: post.slug, category: post.category, card: <PostCard post={post} /> }))} />
      </div>
    </PageShell>
  );
}
