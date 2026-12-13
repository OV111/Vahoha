# Problem

Implementation spec: `docs/product/FOG.md`. Vision summary: `VISION.md` §2.

## The problem

Developers use ChatGPT, Claude and Cursor to learn, ask questions and write code. Those tools answer what you ask. They can't tell you what you never thought to ask.

So developers feel productive, but three things stay hidden:

1. **Blind spots.** They don't know what they don't know.
2. **Decay.** Skills fade because the AI does that part for them.
3. **Direction.** They don't know what's worth learning now, for their goal and today's market.

A chat AI has no history of you, never checks whether you understood, and makes you feel more competent than you are.

## Two feelings of the AI era: misunderstanding and anxiety

- **Misunderstanding.** The code works, so developers think they understand it. They also believe myths about the era ("coding is dead", "just learn prompting").
- **Anxiety.** They want to learn, but there's no system for learning in the AI era. Old courses ignore AI, and AI chat has no structure. So they ask themselves: "Am I falling behind? What do I learn? Am I a fake?"
- **The loop.** Hidden gaps lead to anxiety. Anxiety leads to more reliance on AI. More AI leads to more hidden gaps.

Evidence breaks both feelings. **Misunderstanding becomes proof, and anxiety becomes clarity.** A map with edges is less scary than endless fog. Always pair the fog % with a finite count and one small next step. Sell relief, not fear.

## Code is cheap, concepts are valuable

AI writes code now, so code is cheap. What's valued is **conceptual understanding**: mental models, trade-offs, knowing why something works and what breaks. That's why companies hire seniors first. Juniors with AI produce code they don't understand.

So Vahoha measures **concepts, not syntax**:

- **The fog map shows concepts.** Topics are ideas like event loop, indexes and auth flow, not "can write a for loop".
- **Checks test understanding, not typing:**
  - Explain this
  - Predict what happens
  - Find the bug
  - Pick the trade-off
- **The code already encodes this.** In `learnerMasteryService`, explaining a topic back already counts for more than an exam score, because recognising an answer isn't understanding it.
- **Proven understanding becomes the hiring signal.** It shows that a junior thinks like a senior. That's the reason to hire them.

**Message:** "AI writes the code. Vahoha proves you understand it."

## The method: Ask → Understand → Prove

1. **Ask.** Use the mentor freely, and it gives full answers. AI isn't the enemy.
2. **Understand.** Vahoha shows what you didn't ask and the concept you probably skipped.
3. **Prove.** A 2-minute check without AI. Pass, and the fog clears.

This is "the system for learning in the AI era". ChatGPT only does step 1.

## What Vahoha does

Vahoha isn't another tutor. It's a **diagnosis**: an honest picture of you as a developer, built from evidence and not from what you think about yourself. It answers:

- What am I actually weak at?
- What am I losing because AI does it for me?
- What should I learn next, for my goal, today?

Each gap links to the smallest fix: a layer, a lab or a judgment case. Vahoha keeps re-checking over time.

## Decisions

- **The mentor is where developers ask everything.** It runs on Claude Opus with orchestration, so developers have no reason to go back to ChatGPT or Claude. Every question becomes evidence, so no chat-history import is needed.
- **For all developers.** Nobody picks a level. Vahoha works it out from the evidence.
- **A tool and a game.**

## Where the evidence comes from

- **Questions asked to the mentor.** Repeated topics show gaps ("asked about CORS 9 times in 3 months"). A habit of "fix this" plus pasted code shows dependence.
- **Their repos.** The Project Map repo scan already does part of this.
- **Short no-AI checks.** These confirm what the evidence hints at: explain this code, debug it without help, make a judgment call.

## The game: fog of war

Your skill map starts covered in fog, which is "what you don't know you don't know". Questions and checks clear it:

- **Proven** skills light up.
- **Weak** spots glow red.
- **Decaying** skills, the ones you've let the AI do, fade back into fog.

## Risks

1. **People only switch if the mentor beats ChatGPT when they're stuck.** The current Socratic mode and `solutionGuard` push working developers away. This needs two modes:
   - **"Just help me":** a full answer, still counted as evidence.
   - **The Vahoha part, after the answer:** "here's what you didn't ask" plus a 30-second check.
2. **Cost.** Opus on every question gets expensive. A cheap model handles routing and easy answers, and Opus handles hard questions and the diagnosis. How that maps to Free and Pro is the owner's call.
3. **Marketing.** The product can serve every developer, but the first outreach still has to speak to one group.

## Proving the problem is real

Before building the full solution, find evidence that developers feel this:

- **Talk to 10–15 developers who use AI every day.** Ask about real recent moments, not opinions: "When did you last get stuck without AI? What happened?"
- **Watch for the signal.** They admit they can't do things they used to, or they can't say what they're weak at.
- **Collect public evidence.** Look for studies and posts on AI reliance and skill decay in developers.

If developers don't recognise it in themselves, the problem isn't real yet. Adjust the problem before building more.

## Naming the problem

Whoever names the problem owns the solution. People can't look for a fix to a problem that has no name.

- **Give it one name and use it everywhere: "AI fog".** You code fast, but you can't see what you don't know or what you're losing.
- **Make people feel it in 5 minutes with a free no-AI check.**
  - **What it asks:** explain this code, find this bug, make this call.
  - **What it shows:** their fog map.
  - **Who it's for:** no sign-up for the check itself.
- **Make the result easy to share.** "I'm 62% fogged in backend": a result card developers post. That turns the check into marketing.
- **Keep it honest.** The check must show real gaps, not scare people. Fake fear kills trust. Real discomfort makes people share.

The check is both the marketing and the first step of the product. Taking it creates the evidence the diagnosis needs.

## The smallest first slice

1. **Mentor "just help me" mode.** Full answers, with "what you didn't ask" added after them.
2. **Evidence from each question.** Tag the topic and the type of question, then send it to `learnerMastery`.
3. **A first fog map.** It shows proven, weak, decaying and unknown skills.

## What already exists

- `learnerMastery`
- Server-graded exams
- The mentor
- The judgment simulator
- The Project Map repo scan

What's missing is the evidence intake from questions, and showing the diagnosis first, before "pick a roadmap".
