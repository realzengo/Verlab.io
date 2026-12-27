export const BLOG_CATEGORIES = ["Start", "Earn", "Create", "Grow", "Rules"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export type BlogPost = {
  slug: string;
  title: string;
  /** The search result's line. Keep it under 160 characters. */
  description: string;
  category: BlogCategory;
  published: string;
  updated?: string;
  /** The words set on the cover, public/images/blog/<slug>.jpg (1600 x 900). */
  cover: string;
  /** Written in the small markup read by src/lib/blog.ts. */
  body: string;
  faq: { q: string; a: string }[];
  sources: { label: string; href: string }[];
};
