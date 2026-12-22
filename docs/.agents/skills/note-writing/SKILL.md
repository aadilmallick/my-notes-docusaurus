---
name: note-writing
description: Write and extend the user's coding notes in their personal vault style. Use whenever the user asks to add, write, append, or expand notes (e.g. "add notes on X", "write this up in my notes", "add a section about X to the Docker note"), or when adding content to an existing note. Covers vault layout, heading conventions, voice, formatting, callouts, code blocks, images, and the editing workflow.
---

# Note Writing

Write notes so they read like the rest of the vault: conversational, first-principles tutorial notes for an engineer learning the topic, moving from motivation and mental models into practical commands and references.

## Ask before editing

- Edit a note only when the user explicitly asks to add, write, or change its content.
- If the user asks for a suggestion, review, or critique, propose the change and wait for approval before editing.
- When extending a note, preserve everything already there. Match its surrounding voice, heading depth, list style, and formatting instead of applying this skill mechanically.

## Workflow

1. Find the target note or category folder. Notes live in topic folders such as `devops/`, `backend-engineering/`, `machine-learning/`, `js-frameworks/`, and are numbered like `01-Docker.md`, `02-dev-collaboration-tools.md`.
2. Read the target note (and one or two nearby notes) before writing. Match its heading levels, list style, callout frequency, code-fence style, and voice.
3. Decide where the new material belongs: a new `###`/`####` under an existing `##`, a new `##` section in a logical position, or an extension of a reference list. Keep related topics together and in order.
4. Write the content following the rules below.
5. Re-read the inserted section and check heading hierarchy, language tags on code fences, callout syntax, and spacing. Never reflow or reformat untouched parts of the note.

## Structure and headings

- Notes typically start at `##` (no `#` title; Docusaurus derives the page title from the filename/frontmatter). Heading levels:
  - `##` — major topic/part ("Containers from scratch", "Docker Compose")
  - `###` — concept or subtopic ("How containers work", "Bare metal and virtual machines")
  - `####` — specific technique, command, or example ("chroot", "Volumes", "Making secure containers")
  - `#####` — only for deep nesting; rare
- Use short, Title-Case-ish heading names ("CLI reference", "Advanced container configuration", "Rebasing dev containers").
- Use inline code in headings when naming a command, key, or file: ``#### `chroot` ``, ``#### `depends_on` ``, ``### `crictl` as the CRI CLI``.
- Prefer many small `###`/`####` sections over long unbroken prose.
- Add frontmatter only when the note already uses it (`title`, `sidebar_position`, `aliases`, `tags`). Most notes have none.

## Voice and prose

- Write as a friendly tutorial in first-person plural / direct address: "We can...", "Let's dive deep into...", "You can think of...", "Here's how it works".
- Explain the problem and motivation before the mechanics. Say why a thing exists, then show it.
- Use analogies and mental models: "You can think of the `chroot` command as saying...", "Think of a `veth` pair as a virtual network cable with two ends".
- Be concrete: name real tools, images, ports, paths, and numbers. Walk through a small example, then generalize.
- Contrast related concepts ("X vs Y") and close with a "when to choose which" / "final verdict" list when helpful.
- Keep the tone informal and personal; an occasional aside or parenthetical is fine.
- Put caveats and "aha" points in callouts rather than burying them in paragraphs.

## Emphasis and inline formatting

- **Bold** the term being defined or the key phrase in a bullet: `- **bind mounts**: ...`, `- **isolation**: ...`.
- Use _italics_ sparingly for a term being introduced or emphasized (`_layer caching_`, `_virtualization_`, `_ephemeral_`).
- Use inline code for every command, flag, path, key, and literal: `` `docker run -it` ``, `` `--chown=node:node` ``, `` `${VARIABLE_NAME}` ``.
- In reference lists, bold the flag/key: ``- **`source`:** Path on the host machine...``.
- Quotes are mostly straight; don't normalize existing punctuation.

## Lists

- Definitions and options: bullet with a bold term followed by a brief explanation:
  `- **container runner**: a core component that runs the containers`
- Procedures: numbered list with one action per item; nest sub-steps with indentation and put code blocks under the relevant step.
- CLI/API references: bullets of the form ``- `command` : description`` or ``- `flag` : description``, with descriptions starting lowercase and kept to one line.
- Prefer bullet lists over tables; use a table only for parallel flag/value comparisons.

## Callouts

Use Obsidian callouts freely. They carry definitions, mental models, caveats, and takeaways:

~~~markdown
> [!NOTE]
> Clarifying insight, mental model, or definition.

> [!TIP]
> Practical advice or shortcut.

> [!IMPORTANT]
> The core takeaway the reader must not miss.

> [!WARNING]
> A pitfall or gotcha.

> [!DANGER]
> Something that breaks the app or loses data.
~~~

- `[!NOTE]` is by far the most common. Use it for "think of it as" explanations.
- Put each callout in its own block with a blank line before and after.
- Keep callout bodies to 1-4 sentences; bold the key phrase if useful.

## Code blocks

- Always tag the language: `bash`, `dockerfile`, `yaml`, `json`, `ts`, `tsx`, `js`, `python`, `sql`, `html`, `css`, `hcl`, `md`, etc.
- Add a `title="..."` when showing a file's contents: `` ```bash title=".gitignore" ``, `` ```ts title="main.ts" ``.
- In shell blocks, write the command with short `#` comments explaining each flag or line.
- For steps, show one command per block or a short runnable snippet, and narrate the steps outside the block.
- Intro a block with a sentence, then explain each flag/key in bullets after it.
- For important concepts, include a complete working example (e.g. a full Dockerfile) using multiple code blocks; label variants like `**example 1: secure vite app**`.

## Images, diagrams, embeds

- Put screenshots and illustrations on their own line: `![](https://i.imgur.com/XXXX.jpeg)`. Alt text is usually empty.
- Use the `embed` fence for external resources:

~~~embed
title: "Google Colab"
image: "https://colab.research.google.com/img/colab_favicon_256px.png"
description: ""
url: "https://docs.google.com/..."
favicon: ""
aspectRatio: "100"
~~~

- ASCII architecture/network diagrams inside a plain code block are common and encouraged for showing how components fit together.
- When the user asks for a diagram, draw an Excalidraw drawing and embed it with `![[name.excalidraw]]`.

## Comparisons and verdicts

- End comparison sections with bullets or parallel lists and a "When to choose X" list.
- Use lead-ins like "Here are the key characteristics of..." / "Here are 4 benefits of..." followed by bold-term bullets.

## Obsidian and Docusaurus specifics

- The vault is a Docusaurus docs site; code fences support `title="..."`.
- Vault-local embeds use `![[...]]`; external images use standard Markdown. Wikilinks `[[Note]]` appear in a few notes.
- For Obsidian-specific syntax (callouts, embeds, wikilinks, properties, Mermaid), follow the `obsidian-markdown` skill.

## Template

Use this shape as a starting point for a new section:

~~~markdown
## Topic

One or two sentences of motivation: what problem this solves and why it exists.

### Subtopic

Tutorial explanation with the key term in **bold** and inline `code` for commands.

```bash
# command with a comment explaining it
<command>
```

> [!NOTE]
> The mental model or key takeaway.

#### Specific technique

1. First step, with a short code block if needed.

```bash
<command>
```

2. Second step.

- **option**: what it does
- **option**: what it does

CLI reference:

- `command`: one-line description
- `command --flag`: one-line description
~~~
