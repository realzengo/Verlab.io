import type { BlogPost } from "./types";

export const EARN_POSTS: BlogPost[] = [
  {
    slug: "youtube-partner-program-changes-2027",
    title: "YouTube's new Partner Program rules start February 1, 2027. Here is what to do now",
    description: "From February 1, 2027 new channels need 8,000 watch hours or 20 million Shorts views to earn ads. What changes, who is safe, and what to do before January 31.",
    category: "Rules",
    published: "2026-12-27",
    cover: "The bar doubles February 1",
    body: `
On February 1, 2027 it gets harder to join the YouTube Partner Program, and Shorts get a monthly minimum. If you already earn, there is one thing to do before January 31. If you do not earn yet, the date changes your plan.

> **If you are already in the program:** open YouTube Studio and accept the updated terms by **January 31, 2027**. If you miss it you are not removed, but the features covered by those terms stop paying on February 1 until you accept.

## What changes, side by side

| | Until January 31, 2027 | From February 1, 2027 |
| --- | --- | --- |
| Subscribers | 1,000 | 1,000 |
| Watch hours, last 365 days | 4,000 | 8,000 |
| Or Shorts views, last 90 days | 10 million | 20 million |
| Shorts pay each month | No minimum | 10 million qualified Shorts views in the last 90 days |

The first three lines are the door for **new** channels. Channels already inside do not have to meet them again.

## The Shorts minimum is a different rule

This is the part people mix up. There are two numbers for Shorts:

- **20 million** in 90 days is one way for a new channel to get in.
- **10 million** in 90 days is what every channel needs to be paid from Shorts that month, old channels included.

If you fall under 10 million you stay in the program and your long videos keep earning. Only the Shorts share pauses, until you are back over the line.

## Channels must stay active

YouTube also defines what an active channel is. One of these is enough:

- 1,000 qualified watch hours in the last 365 days
- 1 million qualified Shorts views in the last 90 days
- 2 long videos or 5 Shorts posted every 90 days

A channel that falls below gets 90 days to come back.

![images/studio/samurai-tall,images/studio/deepcar,images/studio/fisherman|For a small faceless channel, a few longer videos now do more than another hundred Shorts.]

## What we would do, by situation

**You are close to the old numbers.** You have until January 31 under the current bar. Put your effort into what counts for you: public long videos if you need hours, Shorts if you need views. Private, unlisted and deleted videos do not count, and neither do views from ads. Check in YouTube's help page how an application already in review is treated.

**You are just starting.** Plan for 8,000 hours. That sounds like a lot until you see how length changes it:

%% bars Views needed for 8,000 hours
4 minutes watched: 120: 120,000 views
8 minutes watched: 60: 60,000 views
12 minutes watched: 40: 40,000 views

One story told in twelve watched minutes needs a third of the views of one told in four.

**You only make Shorts and already earn.** Look at your last 90 days. If you are near 10 million, your Shorts income can switch on and off. Turn your three best Shorts into long videos.

**You are far from all of it.** Fan funding did not change. Channel memberships and Supers open at 500 subscribers with 3 public uploads in 90 days, plus 3,000 watch hours in a year or 3 million Shorts views in 90 days.

## A plan for January

%% steps
Week 1: Accept the terms if you are in the program. Write down your two numbers
Week 2: Pick your best Short and write the ten minute version
Week 3: Publish it, then cut three new Shorts out of it
Week 4: Do it again with the next best one

[[tool:script|Turn a Short into a long script]]
`,
    faq: [
      { q: "Will I lose monetization on February 1, 2027?", a: "Channels already in the program do not have to meet the new entry bar. You do have to accept the updated terms by January 31, 2027, or the related earnings stop until you accept." },
      { q: "Do Shorts views count toward the 8,000 hours?", a: "No. Watch time in the Shorts feed does not count toward watch hours. Shorts have their own route, by views." },
      { q: "Is 10 million or 20 million the Shorts number?", a: "Both, for different things. 20 million in 90 days is an entry route for new channels. 10 million in 90 days is needed to be paid from Shorts each month." },
      { q: "Did fan funding change?", a: "The entry conditions did not. Some channels that turned on fan funding before 2023 must accept a newer commerce agreement by January 31, 2027." },
    ],
    sources: [
      { label: "YouTube Help: updates to the Partner Program", href: "https://support.google.com/youtube/answer/12843009" },
      { label: "YouTube Help: Partner Program eligibility", href: "https://support.google.com/youtube/answer/72851" },
      { label: "YouTube Blog: Partner Program updates for 2027", href: "https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/" },
      { label: "YouTube Help: how to earn money on YouTube", href: "https://support.google.com/youtube/answer/72857" },
    ],
  },
  {
    slug: "can-you-monetize-ai-videos-on-youtube",
    title: "Can you monetize AI videos on YouTube? What the rules really say",
    description: "AI videos can earn on YouTube, but mass-produced ones cannot. What the inauthentic content policy covers, with examples, and a checklist before you apply.",
    category: "Rules",
    published: "2026-12-27",
    cover: "Can AI videos earn?",
    body: `
Yes. YouTube pays channels that use AI for scripts, voices, pictures and editing. What it refuses is video that looks like it came off a production line. The tool is not the problem. The sameness is.

## The rule in one sentence

In July 2025 YouTube renamed its "repetitious content" policy to **inauthentic content**. It covers videos that are repetitive or mass produced, and YouTube says that kind of content was never allowed to earn.

| Usually fine | Usually refused |
| --- | --- |
| AI pictures for a character and a story you invented | The same template filled with new words every day |
| AI help with editing a script you shaped | Slideshows with little or no story |
| The same intro and ending with new content between | Videos you could swap without anyone noticing |
| A series where every episode has its own story | Text scrolling over a background |

## Reused content is a separate problem

A channel can also be refused because the material belongs to others. Clips tied together with little commentary, compilations from other platforms and readings of other people's posts fall here. **Permission does not fix it.** The question is what you added.

## The rule for AI experts

Channels cannot earn when an AI persona is presented as a human expert on health, law, finance or politics. An AI doctor giving a diagnosis is one of YouTube's own examples. A cartoon skeleton that explains how bones heal is a story with a narrator, but keep the claims careful and the sources visible.

![images/studio/robot-tall,images/studio/rider,images/studio/dancer|A clear character and a story of its own: the difference a reviewer can see in ten seconds.]

## What a reviewer looks at

They do not watch everything. They look at your main theme, your most viewed and newest videos, where most of your watch time comes from, your titles and thumbnails, and your About section. The decision is for the whole channel, and a review usually takes about a month.

So the test is simple: open your last nine videos side by side. If a stranger could not tell them apart, neither can the reviewer.

## Do you have to say it is AI?

Only when it looks real and could mislead: a real person doing something they did not do, a real place changed, or a realistic event that never happened. YouTube says that telling viewers does not by itself limit the audience or the earnings. We cover it in [when to label AI content](/blog/ai-content-labels-youtube-tiktok).

## Checklist before you apply

- Each video has its own story, with a beginning and an ending
- The script contains something you found, tested, compared or decided
- One character or one point of view runs through the channel
- No clips, music or voices that belong to somebody else
- The About section says who makes the channel and why
- The nine newest videos do not look like one video nine times

%% steps
Idea: Yours, or bent far enough that it became yours
Script: Shaped by you, checked against real sources
Pictures: One style, made for this story
Edit: Cuts that follow the voice, not a preset

[[tool:bend|Bend a format until it is yours]]
`,
    faq: [
      { q: "Does an AI voice stop monetization?", a: "No. YouTube's policy is about originality and mass production. An original script read by a synthetic voice is judged like any other original script." },
      { q: "Can I use a clone of my own voice?", a: "Yes, and YouTube does not ask you to disclose a clone of your own voice used for a voiceover. Never clone another person without permission." },
      { q: "My channel was refused. What now?", a: "You can appeal within 21 days. Otherwise you can apply again after 30 days, or 90 days if it was refused more than once. Remove or replace the weakest videos first." },
    ],
    sources: [
      { label: "YouTube Help: channel monetization policies", href: "https://support.google.com/youtube/answer/1311392" },
      { label: "YouTube Help: disclosing altered or synthetic content", href: "https://support.google.com/youtube/answer/14328491" },
      { label: "YouTube Community: answers about the July 2025 update", href: "https://support.google.com/youtube/blog/356734251" },
    ],
  },
  {
    slug: "youtube-shorts-rpm",
    title: "YouTube Shorts RPM: how much Shorts pay, and how the money is split",
    description: "How the Shorts creator pool works, why you keep 45%, what music changes, and realistic RPM ranges reported in 2026, with a worked example.",
    category: "Earn",
    published: "2026-12-27",
    cover: "What Shorts pay",
    body: `
Shorts do not pay like normal videos. There is no ad attached to your Short, so there is no price per view. The money goes into a pool, and you get a slice.

## How the pool works

%% steps
Collect: Ads between Shorts are added up every month, country by country
Share music: Part of it pays for the songs used
Divide: The rest is split by each channel's share of engaged views
Pay: You keep 45% of your slice

YouTube gives its own example. Take a country with $100,000 of Shorts ads. After music, $90,000 is left in the pool. A channel with 1% of the views is given $900, and is paid 45% of it: **$405**.

## Does music lower your pay?

Not directly. Your 45% is the same with or without a song. Music changes how much goes into the pool: a Short with one track sends half of its money there, and one with two tracks sends a third.

## So what is the RPM?

RPM is what you earn for a thousand views after YouTube's share. YouTube publishes no average for Shorts, by niche or by country. What exists are reports from companies that manage channels, and they do not agree with each other:

| Who reported it | Figure for 1,000 views |
| --- | --- |
| AIR Media-Tech, United States, 274 channels | $0.33 |
| AIR Media-Tech, range between niches | $0.02 to $1.48 |
| Fluxnote, United States and United Kingdom | $0.18 to $0.30 |
| Fluxnote, India, Pakistan, Bangladesh | $0.02 to $0.05 |

Treat them as a rough range, never as a promise. The viewer's country moves the number more than anything you do in the edit.

%% bars A million Shorts views at different RPMs
At $0.05: 50: $50
At $0.15: 150: $150
At $0.33: 330: $330

## The rule that arrives in February 2027

From February 1, 2027 a channel needs 10 million qualified Shorts views in the last 90 days to be paid from the Shorts pool that month. Below that you stay in the program, but Shorts pay nothing until you are over the line again. See [everything that changes](/blog/youtube-partner-program-changes-2027).

## Views that do not count

- Clips from films or television that were not edited
- Reuploads from other channels or platforms
- Compilations with nothing original added
- Views from bots or paid tricks
- Shorts that are not suitable for advertisers

## How to earn more from the same Shorts

1. **Use Shorts as the door.** Link the Short to a long video on the same story. Long videos keep 55% of their ads.
2. **Sell one thing.** A single affiliate link that fits the niche can beat a million views of pool money.
3. **Speak to one country.** Language, prices and examples decide who watches.
4. **Make people finish.** Engaged views are the ones that count for pay.

![images/studio/dog,images/studio/car-tall,images/studio/surfer|Same length, same effort. Who watches decides what each one earns.]

[[tool:clipping|Cut one long video into Shorts]]
`,
    faq: [
      { q: "How much do Shorts pay for 1 million views?", a: "Reported RPMs for 2026 go from a few cents to around 33 cents in the United States, which means roughly $50 to $330 for a million views. Your own number is in YouTube Studio." },
      { q: "Why is Shorts RPM so low?", a: "Ads play between Shorts, not on them, and one ad covers several Shorts. The money is then shared with music and with every monetizing channel in the country." },
      { q: "What is an engaged view?", a: "Since March 2025 the public counter goes up each time a Short starts or replays. Engaged views is the older, stricter count, and it is the one used for earnings and for the Partner Program." },
    ],
    sources: [
      { label: "YouTube Help: Shorts monetization policies", href: "https://support.google.com/youtube/answer/12504220" },
      { label: "YouTube Help: get started with Shorts", href: "https://support.google.com/youtube/answer/10059070" },
      { label: "YouTube Help: revenue shares", href: "https://support.google.com/youtube/answer/72902" },
      { label: "AIR Media-Tech: Shorts RPM data 2026", href: "https://air.io/en/air-data-findings/youtube-shorts-rpm-vs-long-form-how-much-do-shorts-earn-in-2026" },
      { label: "Fluxnote: Shorts RPM by country", href: "https://fluxnote.io/guides/youtube-shorts-rpm-by-country" },
    ],
  },
  {
    slug: "tiktok-creator-rewards-faceless",
    title: "TikTok Creator Rewards for faceless pages: the requirements, explained",
    description: "What TikTok's Creator Rewards Program asks for, which views count, why some one minute videos earn nothing, and how a faceless page can qualify.",
    category: "Earn",
    published: "2026-12-27",
    cover: "TikTok pays past one minute",
    body: `
TikTok does not ask for a face. It asks for a real account, a long enough video and something original. Here is each condition and where faceless pages usually trip.

## What the account needs

| Condition | Detail |
| --- | --- |
| Age | 18 or older, 19 in South Korea |
| Account | Personal, in good standing |
| Followers | At least 10,000 |
| Views | At least 100,000 in the last 30 days |
| Country | You must be in a country where the program is open |

The country list changes. Look in the app, under creator tools, before you build a plan on it. If your country is not there, the page can still grow and earn in other ways.

## What the video needs

- At least **one minute** long
- Original, and posted after you joined
- At least **1,000 qualified views** from the For You feed
- Not a Duet, a Stitch, a Photo Mode post or a sponsored post

## Which views count

A qualified view comes from the For You feed, from a different person each time, and lasts at least five seconds. Paid views, fake views and views from people who marked the video as disliked are left out.

This explains the most common complaint: "I have a million views and I was paid for half". Many of those views were repeats, left early, or did not come from the feed.

%% steps
0 to 5 seconds: Under this, the view does not qualify. Your first line is worth money
Around 20 seconds: Give the second surprise here, before people settle
Past 60 seconds: The video is long enough. End on the answer, not on a slogan

## Why a one minute video can earn nothing

1. It runs 58 seconds. Leave a margin and aim for 65 to 80.
2. It was posted before you joined the program.
3. It reuses footage, a voice or a script that others posted.
4. It is under 1,000 qualified views.
5. It is an ad, even a small one.

![images/studio/deepcar,images/studio/fisherman,images/studio/astronaut|Stories with a clear question hold people past the first five seconds.]

## Faceless and original at the same time

Original means you made something that was not there before. For a faceless page:

- Write your own script, even when the story is known
- Make your own pictures instead of borrowing clips
- Keep one narrator and one style, so the page is recognizable
- Turn on the AI label when a scene looks real

## Money that does not depend on the program

| Way | When it makes sense |
| --- | --- |
| Affiliate links | A niche with things people already buy |
| Brand deals | A clear audience, even a small one |
| Your own product | Templates, prints, a short course |
| YouTube | The same story, longer, on a second platform |

[[tool:voice|Voice a story longer than one minute]]
`,
    faq: [
      { q: "Can a faceless account join Creator Rewards?", a: "Yes. The published conditions are about age, country, followers, views, length and originality. None of them asks for a face." },
      { q: "How much does TikTok pay for 1,000 views?", a: "TikTok does not publish a rate. Creators report very different numbers, and only qualified views are counted." },
      { q: "Do AI videos qualify?", a: "The program asks for original content. AI can help you make it. Realistic AI scenes need the AI label, and copied content does not qualify whatever made it." },
    ],
    sources: [
      { label: "TikTok Support: Creator Rewards Program", href: "https://support.tiktok.com/en/business-and-creator/creator-rewards-program/creator-rewards-program" },
      { label: "TikTok Creator Academy: Creator Rewards Program", href: "https://www.tiktok.com/creator-academy/article/creator-rewards-program" },
      { label: "TikTok Support: AI-generated content", href: "https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content" },
    ],
  },
];
