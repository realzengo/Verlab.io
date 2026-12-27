import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ArticleBody, Inline } from "@/components/blog/ArticleBody";
import { PostCard } from "@/components/blog/PostCard";
import { Footer } from "@/components/landing/Footer";
import { Nav } from "@/components/landing/Nav";
import { BLOG_POSTS, coverOf, formatDay, getPost, parseBody, readingMinutes, relatedPosts } from "@/lib/blog";
import "@/components/landing/site/site.css";

const SITE = "https://verlab.io";

export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_POSTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const url = `${SITE}/blog/${post.slug}`;
  const images = [{ url: `${SITE}${coverOf(post)}`, width: 1600, height: 900, alt: post.cover }];
  return {
    title: `${post.title} | Verlab`,
    description: post.description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: post.title, description: post.description, url, images, publishedTime: post.published, modifiedTime: post.updated ?? post.published },
    twitter: { card: "summary_large_image", title: post.title, description: post.description, images },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const blocks = parseBody(post.body);
  const contents = blocks.flatMap((block) => (block.kind === "h2" ? [block] : []));
  const url = `${SITE}/blog/${post.slug}`;
  const publisher = { "@type": "Organization", name: "Verlab", url: SITE };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BlogPosting", headline: post.title, description: post.description, image: `${SITE}${coverOf(post)}`, datePublished: post.published, dateModified: post.updated ?? post.published, mainEntityOfPage: url, author: publisher, publisher },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Blog", item: `${SITE}/blog` },
          { "@type": "ListItem", position: 2, name: post.title, item: url },
        ],
      },
      { "@type": "FAQPage", mainEntity: post.faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a.replace(/\*\*|\[([^\]]+)\]\([^)]+\)/g, "$1") } })) },
    ],
  };

  return (
    <div className="st-light relative isolate flex min-h-screen flex-col bg-white text-body">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div aria-hidden className="st-dawn absolute inset-x-0 top-0 -z-10 h-[760px]" />
      <Nav />
      <main className="flex-1">
        <article>
          <header className="mx-auto max-w-[940px] px-4 pt-[104px] text-center sm:px-6 sm:pt-[132px]">
            <Link href="/blog" className="inline-flex items-center gap-1 rounded text-[15px] font-medium text-[#0b5ed6] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary">
              <ChevronLeft className="h-4 w-4" /> All guides
            </Link>
            <h1 className="st-title mt-5 text-balance text-[34px] leading-[1.1] text-heading sm:text-[54px]">{post.title}</h1>
            <p className="mt-5 text-[15px] text-subtle">
              {post.category} · {formatDay(post.updated ?? post.published)} · {readingMinutes(post)} min read
            </p>
          </header>
          <div className="mx-auto mt-9 max-w-[1120px] px-4 sm:mt-12 sm:px-6">
            <Image src={coverOf(post)} alt={post.cover} width={1600} height={900} priority sizes="(max-width: 1120px) 100vw, 1080px" className="h-auto w-full rounded-[20px] shadow-[0_50px_90px_-50px_rgba(12,24,60,0.5)] sm:rounded-[32px]" />
          </div>

          <div className="mx-auto grid max-w-[1120px] gap-x-16 px-4 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[210px_minmax(0,720px)]">
            <nav aria-label="In this guide" className="hidden lg:block">
              <div className="sticky top-24">
                <p className="text-[14px] font-semibold text-heading">In this guide</p>
                <ul className="mt-3 space-y-2.5 text-[14px] leading-[1.45]">
                  {contents.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`} className="text-subtle transition-colors hover:text-[#0b5ed6]">
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            <div className="min-w-0">
              <ArticleBody blocks={blocks} />

              <section className="mt-16">
                <h2 className="st-title text-[27px] text-heading sm:text-[32px]">Questions people ask</h2>
                <div className="mt-6 space-y-3">
                  {post.faq.map((item) => (
                    <details key={item.q} className="group rounded-[20px] bg-[#f6f7f8] px-6 py-5 text-[17px] leading-[1.65]">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold tracking-[-0.02em] text-heading [&::-webkit-details-marker]:hidden">
                        {item.q}
                        <span aria-hidden className="relative h-3.5 w-3.5 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-[1.5px] before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-[1.5px] after:bg-current after:transition-transform group-open:after:scale-y-0" />
                      </summary>
                      <p className="mt-3">
                        <Inline text={item.a} />
                      </p>
                    </details>
                  ))}
                </div>
              </section>

              {post.sources.length > 0 && (
                <section className="mt-12 border-t border-[#e6e8ec] pt-7">
                  <h2 className="text-[15px] font-semibold text-heading">Sources</h2>
                  <ul className="mt-3 space-y-1.5 text-[15px]">
                    {post.sources.map((source) => (
                      <li key={source.href}>
                        <a href={source.href} target="_blank" rel="noopener noreferrer" className="text-subtle underline decoration-black/15 underline-offset-[3px] hover:text-[#0b5ed6]">
                          {source.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </article>

        <section className="mx-auto max-w-[1328px] px-4 pb-24 pt-24 sm:px-6 sm:pb-32 sm:pt-32">
          <h2 className="st-title mb-8 text-[28px] text-heading sm:text-[36px]">Keep reading</h2>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts(post).map((other) => (
              <PostCard key={other.slug} post={other} />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
