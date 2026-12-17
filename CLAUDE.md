# Second brain

A single-file notes app (`index.html`, about 135 KB, no build step, no dependencies). Capture fast, sort with PARA, link notes, see them as a living neural graph, and ask Claude questions about them. Built for stylus and touch. Ships as a Claude artifact and as an Android APK (WebView wrapper).

Read `PRD.md` for what the product is meant to do. This file is how to work on the code.

## Commands

```
npm install          # once, installs jsdom for tests
npm run syntax       # node --check on the inline script
npm test             # smoke.js, smoke2.js, smoke3.js, rm.js (all must print ALL PASSED / RM OK)
npm run apk          # writes dist/SecondBrain-APK-project.zip
```

Tests read `index.html` from the repo root. Set `SB_HTML=/path/to/file.html` to test another copy.

## Where things are in index.html

The file is one `<style>`, the markup, then one `<script>` IIFE. Sections are marked `/* ---------- name ---------- */`:

icons, helpers, toast, storage, ink drawing helpers, list rendering, note view, actions, picker, triage (sort inbox), ink pad, neural graph engine, connections (data, ideas, linking), brain view, mini connection map, Claude features, events, start.

Find a section with `grep -n "^/\* ---------- " index.html`.

## Data model

One note = one object. The `ink` field is a JSON string of strokes.

```
{id, title, body, takeaway, bucket, tags, created, updated, reviewed, pinned, ink}
bucket: inbox | projects | areas | resources | archive
id: yyyymmdd-hhmm (Zettelkasten style)
```

- Links are `[[Note title]]` in the body. Tags are `#tag`. Checklists are `- [ ]`.
- Storage: `localStorage` key `sb.notes.v1` always. When the Claude runtime exists, also `db.collection('data/users/'+uid)`, one doc per note, merged on first snapshot.
- Other keys: `sb.pen` (palm rejection preference).
- Runtime capabilities declared on the artifact: `db`, `user`, `sample`. Without `window.claude` the app runs local-only and the Claude features hide.

## Views and state

- `view.mode` is `notes`, `brain` or `ask`. `showMode(m)` switches. `view.id` is the open note. `view.panel` is the open top-bar panel (`search`, `filter`, `cap`).
- The top bar is hidden while a note is open (`updateModebar()` handles this).
- Click handling is one `switch(act)` on `data-act` near the end of the file. New buttons need a `data-act` and a case there.
- `window.__sb` exposes `{notes, ink, tr, view, brain, mini, ask}` for tests only.

## Rules that keep this app working

1. **Surgical changes only.** Use the `sb-surgical-patch` skill: a Python patch that asserts each target string occurs exactly once. Do not refactor working code. Make one change, test, then ask for review before the next.
2. **No dependencies, no build.** Everything stays in `index.html`. Fonts come from Google Fonts with system fallbacks.
3. **Escape everything.** Note text and any Claude answer go through `esc()` before `innerHTML`. Claude answers are untrusted.
4. **Never put a `<style>` inside an element that gets `innerHTML` rewritten.** It is wiped on the next render. Put it before the element.
5. **Touch targets are at least 44px** and use `touch-action: manipulation`. Honour `prefers-reduced-motion` and dark mode.
6. **Claude features** follow the `sb-claude-feature` skill: call from a click handler, hide when `sample` is null, show a privacy line, never send ink data.
7. **UI copy:** plain verbs, sentence case, no em dashes, errors say what happened and what to do. Same action keeps the same name everywhere (Save, Undo, Link).
8. **Design tokens** are in `:root`. Use the `sb-japan-design` skill before changing colours or type.

## Known gotchas (each one has bitten before)

- A card body class named `.cb` collided with the checklist `.cb`. Class names here are shared across the whole file, so grep before adding one.
- In Connect mode, hexagon tag nodes swallowed hits meant for notes. `hit(p,type,notesOnly)` exists for this.
- Global `.tools` has margins. Inside the top bar it is reset with `.top .tools{margin:0}`.
- The brain view height is `100dvh - 60px` and assumes the top bar is exactly 60px.
- jsdom has no canvas. Tests mock `getContext` with a Proxy whose `createRadialGradient` returns `{addColorStop(){}}`.
- Real pen pressure, palm rejection and the feel of animations are only simulated in tests. Say so when reporting.

## Releasing

- **Artifact:** use the `sb-publish` skill. Slug `b4bcc77a-fd34-450d-8f26-37a936be81c3`. Always read the live version first and pass it as `base_version`. Tell the user it was **updated**, never "published".
- **APK:** use the `sb-apk` skill. The APK has no Claude runtime, so Ask and the Claude helpers are hidden.
