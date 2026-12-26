import { ArrowUpRight, Zap } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { VerifiedBadge } from "@/components/landing/VerifiedBadge";

interface Testimonial {
  name: string;
  image?: string;
  quote: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Jonathan",
    image: "/reviewers/reviewer-02.jpeg",
    quote: "Niche Bending and the MCP alone replaced three tools we were paying for across the team.",
  },
  {
    name: "Maya",
    image: "/reviewers/reviewer-01.jpeg",
    quote: "I paste the top videos in my niche and Verlab hands me a bent SOP in seconds.",
  },
  {
    name: "Zex2d",
    image: "/reviewers/reviewer-07.jpeg",
    quote: "The pacing and hook data alone paid for the subscription in the first week.",
  },
  {
    name: "Marcus",
    image: "/reviewers/reviewer-05.jpeg",
    quote: "I run five niches solo now. Verlab's SOPs mean I'm never staring at a blank timeline.",
  },
  {
    name: "Priya",
    image: "/reviewers/reviewer-04.jpeg",
    quote: "We went from guessing formats to shipping a proven script every morning.",
  },
  {
    name: "Owen",
    image: "/reviewers/reviewer-03.jpeg",
    quote: "Voice Studio finally sounds like a person, not a robot reading a teleprompter.",
  },
];

function TestimonialCard({ name, image, quote }: Testimonial) {
  return (
    <div className="vs-card p-5 sm:p-6">
      <div className="flex items-center gap-2.5">
        <Avatar name={name} src={image} size="md" />
        <span className="text-[15px] font-semibold text-white">{name}</span>
      </div>
      <p className="mt-4 text-[15px] leading-[1.55] text-white/65 sm:text-base">{quote}</p>
    </div>
  );
}

export function TestimonialsGridSection() {
  return (
    <section className="w-full py-10 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex justify-center">
          <VerifiedBadge label="Testimonials" className="mb-5 sm:mb-6" />
        </div>
        <h2 className="vs-title vs-title-fade text-center text-[26px] leading-[1.06] sm:text-[40px] lg:text-[52px]">
          <span className="sm:hidden">Verlab Has Generated Millions of Views. For Thousands of Creators.</span>
          <span className="hidden sm:inline">
            Verlab Has Generated Millions of Views.
            <br />
            For Thousands of Creators.
          </span>
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4">
          {TESTIMONIALS.map((testimonial) => (
            <TestimonialCard key={testimonial.name} {...testimonial} />
          ))}
        </div>

        <div className="mt-8 flex justify-center sm:mt-10">
          <a
            href="/pricing"
            className="vs-btn h-12 rounded-xl! px-7 text-base"
          >
            <Zap className="h-4 w-4 fill-white" />
            See Plans
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
          </a>
        </div>
      </div>
    </section>
  );
}
