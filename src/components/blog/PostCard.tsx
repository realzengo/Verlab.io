import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/content/blog/types";
import { coverOf, readingMinutes } from "@/lib/blog";
import { cn } from "@/lib/utils";

/** One article: its cover, its title and how long it takes. */
export function PostCard({ post, big, heading: Heading = "h3" }: { post: BlogPost; big?: boolean; heading?: "h2" | "h3" }) {
  return (
    <Link href={`/blog/${post.slug}`} className={cn("group block rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4", big && "lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center lg:gap-12")}>
      <span className={cn("relative block aspect-video overflow-hidden bg-[#01040c]", big ? "rounded-[24px] sm:rounded-[30px]" : "rounded-[22px]")}>
        <Image src={coverOf(post)} alt="" fill priority={big} sizes={big ? "(max-width: 1024px) 100vw, 780px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px"} className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.03]" />
      </span>
      <span className={cn("block", big ? "mt-6 lg:mt-0" : "mt-5 px-1")}>
        <span className="block text-[14px] text-subtle">
          <span className="font-medium text-[#0b5ed6]">{post.category}</span> · {readingMinutes(post)} min read
        </span>
        <Heading className={cn("text-balance text-heading", big ? "st-title mt-3 text-[28px] leading-[1.15] sm:text-[38px]" : "mt-2 text-[20px] font-semibold leading-[1.3] tracking-[-0.03em]")}>{post.title}</Heading>
        <span className={cn("mt-2.5 text-body", big ? "block text-[17px] leading-[1.6]" : "line-clamp-2 text-[15px] leading-[1.55]")}>{post.description}</span>
      </span>
    </Link>
  );
}
