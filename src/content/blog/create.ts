import type { BlogPost } from "./types";

export const CREATE_POSTS: BlogPost[] = [
  {
    slug: "best-ai-video-generators",
    title: "Best AI video generators for faceless videos: Veo, Kling, Sora, Seedance and Grok",
    description: "Which AI video model to use for which shot. Length, resolution and strengths of Veo 3, Kling 3.0, Sora 2, Seedance and Grok Imagine, with prompts to copy.",
    category: "Create",
    published: "2026-12-27",
    cover: "Which video model?",
    body: `
There is no best model. There is a best model for this shot. A calm landscape, a talking animal and a car chase ask for different things, and picking wrong costs you credits and an evening.

## The quick answer

| You need | Start with |
| --- | --- |
| A realistic scene with sound | Veo 3 Quality |
| A quick realistic test | Veo 3 Fast |
| Camera movement that feels like cinema | Kling 3.0 |
| Things that fall, splash or break | Sora 2 |
| One shot longer than ten seconds | Seedance 2.5 |
| A cheap, lively idea | Grok Imagine |

## What each one gives you in Verlab

| Model | Clip length | Resolution |
| --- | --- | --- |
| Veo 3 Fast | 4, 6 or 8 seconds | 720p or 1080p |
| Veo 3 Quality | 4, 6 or 8 seconds | 720p or 1080p |
| Sora 2 | 4, 8 or 12 seconds | 720p |
| Kling 3.0 | 5 or 10 seconds | 720p or 1080p |
| Seedance 2 | 5 or 10 seconds | 480p or 720p |
| Seedance 2.5 | 5 to 30 seconds | 480p or 720p |
| Grok Imagine | 6 seconds | 480p or 720p |

These are the settings available in Verlab on December 27, 2026. The same models can offer other options elsewhere.

## Write the prompt like a shot, not like a wish

%% steps
Who: One subject, described once
Does what: One action. Two actions make two shots
Where: Place and time of day
How it is filmed: Close, wide, slow push, from above
Style: The one sentence you use for every shot in the video

A prompt built that way:

> A lone diver sinks past a wrecked car at the bottom of a lake. Dark blue water, one beam of light from above. Slow camera push toward the diver. Hand-drawn 2D cartoon, soft grain.

And the kind that wastes credits: "epic underwater scene, amazing, 4K, viral".

![images/studio/dancer,images/studio/robot-tall,images/studio/barrel|Different looks, same recipe: one subject, one action, one camera move.]

## Start from a picture

For faceless channels this is the biggest improvement you can make. Generate a still first, get the character right, then use that image as the first frame of the clip. You keep the same face, clothes and colours from shot to shot, and you throw away fewer clips.

## Spend less

1. Test the idea on a fast model at a low resolution.
2. Fix the prompt there, not on the expensive one.
3. Make only the shots people will remember on the premium model.
4. Hold a still with a slow zoom for the quiet lines. Nobody notices.

A one minute story needs around fifteen shots. Three or four of them deserve the best model.

## What still goes wrong

- **Text inside the video.** Letters melt. Add words in the edit.
- **Hands doing small things.** Frame wider or cut earlier.
- **Two people talking.** Make each one alone, then cut between them.
- **Long actions.** Ask for the middle of the action, not the whole of it.

[[tool:video|Try one prompt on every model]]
`,
    faq: [
      { q: "Which AI video generator has sound?", a: "In Verlab, Veo 3, Sora 2 and Seedance 2.5 can make sound with the picture. For narrated videos you will usually replace it with your own voiceover." },
      { q: "Which model makes the longest clips?", a: "Seedance 2.5, up to 30 seconds in one shot. Most stories are better with shorter shots cut together." },
      { q: "Can I use the clips on a monetized channel?", a: "YouTube allows AI visuals when the video as a whole is original. Check the terms of the tool you use, and label realistic scenes that did not happen." },
    ],
    sources: [
      { label: "Verlab: Video Generator", href: "https://verlab.io" },
      { label: "YouTube Help: channel monetization policies", href: "https://support.google.com/youtube/answer/1311392" },
    ],
  },
  {
    slug: "ai-voiceover-guide",
    title: "AI voiceover for YouTube and TikTok: how to stop sounding like a robot",
    description: "Pick the right AI voice, write for the ear, fix pacing and pronunciation, and clone your own voice the right way. A practical guide for faceless videos.",
    category: "Create",
    published: "2026-12-27",
    cover: "Stop sounding like a robot",
    body: `
When a voiceover sounds fake, people blame the voice. Most of the time it is the script. It was written to be read, and now somebody is saying it.

## Write for the ear

| On paper | Out loud |
| --- | --- |
| The vessel subsequently sank within minutes. | Four minutes later, it was gone. |
| Approximately 40% of participants declined. | Four out of ten said no. |
| It is important to note that he was alone. | He was alone. |

Four habits do most of the work:

- One idea in each sentence
- Short words when a short word exists
- Numbers people can picture
- A full stop where you want silence

## Choose the voice for the story

| Story | Voice to look for |
| --- | --- |
| Horror, crime | Low, slow, close to the microphone |
| History, survival | Warm storyteller |
| Science, what if | Clear and curious |
| Comedy, characters | Young, fast, a little strange |
| Trailers, sport | Big and dramatic |

Test it on your hardest sentence, not on "hello, welcome". Then keep it. The voice is your channel's face.

## Pacing is the edit you can hear

%% steps
First line: Slightly faster. You are catching somebody who is leaving
Build: Normal speed, steady
Before the twist: Half a second of nothing
Last line: Slower, then stop. No goodbye

Around 150 words fill one minute at a normal pace. For a one minute video, write 140 and let it breathe.

## Fix the words it gets wrong

Names, places and numbers are where synthetic voices fall. Write them the way they sound:

- "1066" becomes "ten sixty-six"
- "Dr." becomes "Doctor"
- "Nguyen" becomes "win", if that is how the person says it
- Spell short forms with spaces: "F B I"

Generate the voice line by line. Fixing one line is quicker than redoing a minute.

![images/studio/deepcar,images/studio/samurai-tall,images/studio/robot-tall|A dark story, a war story and a comedy should never share the same voice.]

## Clone your own voice

A clone gives you your own sound without recording every day. For a clean result:

1. Record in a small room with soft things in it. A wardrobe works.
2. Speak the way you want the videos to sound.
3. No music, no echo, no second person.
4. Listen on a phone speaker before you accept it.

**Only clone a voice that is yours, or that you have clear permission to use.** YouTube does not ask you to disclose a clone of your own voice. Copying a celebrity is another matter, on every platform.

[[tool:voice|Hear your script in a natural voice]]

## Before you export

- Listen once with your eyes closed. Where did you drift?
- Keep the music well under the voice
- Add captions. Many people watch without sound
`,
    faq: [
      { q: "Can YouTube detect an AI voice, and does it matter?", a: "Its systems can detect some AI content. An AI voice is not against the rules and does not stop a channel from earning. Copied or mass-produced videos do." },
      { q: "How many words is a 60 second voiceover?", a: "About 150 at a normal pace. Aim for 140 so there is room for silence." },
      { q: "Can I voice videos in another language?", a: "Yes. Translate the meaning, not the words, and have a native speaker listen once if you can." },
    ],
    sources: [
      { label: "YouTube Help: disclosing altered or synthetic content", href: "https://support.google.com/youtube/answer/14328491" },
      { label: "YouTube Help: channel monetization policies", href: "https://support.google.com/youtube/answer/1311392" },
    ],
  },
  {
    slug: "how-to-clip-youtube-videos",
    title: "How to clip YouTube videos into Shorts without getting into trouble",
    description: "How to choose the right moments in a long video, frame them for a phone, and stay on the right side of copyright and YouTube's reused content rule.",
    category: "Create",
    published: "2026-12-27",
    cover: "One video, a week of clips",
    body: `
A good hour of video hides five or six Shorts. Finding them is a skill, and it starts with a question most people skip: am I allowed to use this?

## First, whose video is it?

| Source | Can you clip it? |
| --- | --- |
| Your own video | Yes |
| A client or creator who hired you | Yes, within what you agreed in writing |
| A creator with an open clipping program | Yes, by the rules of that program |
| Creative Commons | Yes, if you follow the licence |
| Somebody else's podcast or stream | Not without permission |

Fair use exists in some countries, for things like commentary and criticism. It is judged case by case. Adding captions and a zoom is not commentary.

> **Permission and payment are two different things.** You can have the right to post a clip and still be refused by the Partner Program, because clips with little added are reused content.

## How to spot the moment

Read the transcript instead of watching. It is five times faster. You are looking for:

- A sentence that makes sense with nothing before it
- A number that surprises
- A disagreement
- A story with an ending
- The moment somebody laughs, stops or changes their mind

%% steps
Start late: Begin on the strongest sentence, not on the question before it
Cut the middle: Remove every breath and every "you know"
End early: Stop on the answer. The best ending feels one second too soon

[[tool:clipping|Find the best moments in a long video]]

## Frame it for a phone

1. Keep the face in the upper half. Captions and buttons live at the bottom.
2. One person speaking: crop close. Two people: cut between them or stack them.
3. Captions of two to four words at a time, in the middle third.
4. Check it at arm's length on a real phone.

![images/studio/dancer,images/studio/rider,images/studio/dog|Tall frame, one subject, and room left for the words: readable at arm's length.]

## Add something that is yours

This separates a clip channel that earns from one that is refused:

- A first line in your own voice that says why it matters
- A correction, a source or a second opinion
- A comparison with another moment
- Drawings or animation over the audio

## A week from one video

| Day | Clip |
| --- | --- |
| Monday | The strongest sentence |
| Tuesday | The surprising number |
| Wednesday | The disagreement |
| Thursday | The short story |
| Friday | The mistake and the lesson |
| Weekend | The full video, linked from all five |

## Music and length

Shorts can run up to three minutes. But a Short over one minute with **any** active copyright claim is blocked everywhere and earns nothing, so be careful with songs in longer clips.
`,
    faq: [
      { q: "Is it legal to clip somebody else's YouTube video?", a: "Usually you need permission. Fair use covers some commentary and criticism in some countries, but it is decided case by case and it does not protect you from a claim." },
      { q: "Can clip channels be monetized?", a: "Only when they add something: commentary, a story, real editing. Clips with little change are reused content, even with permission." },
      { q: "How long should a clip be?", a: "As long as the thought. Most good ones land between 20 and 60 seconds." },
    ],
    sources: [
      { label: "YouTube Help: copyright basics", href: "https://support.google.com/youtube/answer/2797466" },
      { label: "YouTube Help: reused content", href: "https://support.google.com/youtube/answer/1311392" },
      { label: "YouTube Help: three minute Shorts", href: "https://support.google.com/youtube/answer/15424877" },
    ],
  },
  {
    slug: "youtube-automation-with-ai",
    title: "YouTube automation with AI: what to automate and what to keep",
    description: "A realistic YouTube automation workflow with Claude or ChatGPT: which steps to hand over, which ones to keep, and what one video costs you in time.",
    category: "Create",
    published: "2026-12-27",
    cover: "Automate the boring half",
    body: `
"YouTube automation" is often sold as money while you sleep. The honest version is smaller and more useful: machines do the slow parts, and you keep the parts that make people subscribe.

## Keep or hand over

| Step | Who does it | Why |
| --- | --- | --- |
| Choosing the idea | You | This is most of the result |
| Finding what is rising | AI | Reading thousands of videos is slow |
| First draft of the script | AI | A draft is easier to fix than an empty page |
| The hook and the ending | You | Two lines decide the video |
| Checking the facts | You | AI invents with confidence |
| Voice | AI | Same quality every day |
| Pictures and shots | AI, with your style line | You choose, it draws |
| The last look before posting | You | You are responsible for it |

Channels that hand over the first and last lines all end up looking alike. YouTube has a name for that, inauthentic content, and it does not pay for it.

## A workflow for one short

%% steps
Find: Three outliers from small channels
Bend: Keep the structure, change the topic
Write: Draft with AI, rewrite the first and last lines yourself
Voice: One narrator, generated line by line
Draw: One style sentence, one image for each line
Cut: Follow the voice. Captions last

## Run it from a chat

Claude and ChatGPT can use outside tools through connectors. When your video tools are connected, you stop moving files between tabs and just ask:

> Find three rising history videos from small channels. Tell me the structure of the best one. Then write a script with that structure about the pigeon that saved two hundred soldiers.

Then you read it, fix the hook, and ask for the voice.

[[tool:chat|Connect Verlab to Claude or ChatGPT]]

![images/studio/astronaut,images/studio/deepcar,images/studio/dog|Three stories from the same kind of workflow. The ideas and the endings were chosen by a person.]

## What a batch looks like

Working on one video at a time is what makes people quit. Work on one **step** at a time:

| Session | Output |
| --- | --- |
| One | Five ideas, five hooks |
| Two | Five scripts, facts checked |
| Three | Five voiceovers |
| Four | All the pictures |
| Five | Five edits, scheduled |

## The warnings nobody puts in the thumbnail

- Courses that promise a fixed income are selling the course.
- Ten channels with the same template are one problem, ten times.
- An AI persona presented as a real expert on money, health, law or politics cannot earn on YouTube.
- If you would not watch it, posting it faster will not help.
`,
    faq: [
      { q: "Is YouTube automation allowed?", a: "Using tools is allowed. Mass-produced videos with little difference between them are not eligible to earn." },
      { q: "Can ChatGPT or Claude make a whole video?", a: "They can plan, write and call other tools that make voices, pictures and clips. You still choose the idea and check the result." },
      { q: "How long does one short take?", a: "It depends on the style. Batching the steps saves more time than any single tool." },
    ],
    sources: [
      { label: "YouTube Help: channel monetization policies", href: "https://support.google.com/youtube/answer/1311392" },
      { label: "Verlab for Claude and ChatGPT", href: "https://verlab.io/mcp" },
    ],
  },
];
