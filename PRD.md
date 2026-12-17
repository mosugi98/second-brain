# Second brain: Product Requirements

Status: v4 live as a Claude artifact; APK project ready to build. Last updated: 2026-12-17.

## 1. Problem

Notes apps either bury ideas in folders or ask you to learn a system before they help. People lose good ideas because capturing is slow, sorting never happens, and related notes never meet. Handwriting is an afterthought on most of them.

## 2. Product

A second brain you can use in under 30 seconds. Capture first, sort later, link often, revisit. It uses the PARA method (Projects, Areas, Resources, Archive) with an Inbox, works well with a stylus, shows your notes as a living network, and lets you ask Claude questions answered only from your own notes.

## 3. Goals

1. Capture a note in under 30 seconds, from any view.
2. Make sorting feel like a game, not a chore.
3. Make connections visible and easy to create.
4. Work with finger and stylus equally well, on a phone first.
5. Keep the screen quiet. Controls appear only when tapped.
6. Keep notes private. Nothing leaves the device except what the user asks Claude about.

## 4. Non-goals (for now)

- Team sharing or real-time collaboration.
- Rich-text or Markdown editing toolbar.
- Images, audio or file attachments.
- Sync for the APK build.
- Saving the brain layout between visits (deferred, see roadmap).

## 5. Users and jobs

Primary: one person who wants a fast personal notes system on a phone or tablet, often with a stylus.

| Job | Feature |
| --- | --- |
| "I have a thought, get it down now" | + button, capture panel, Save to Inbox |
| "Write or draw it by hand" | Ink pad with pen pressure, eraser, undo |
| "Clear my inbox" | Sort your inbox (triage) |
| "What connects to what?" | Brain view, mini map in each note, Connect mode |
| "I forgot what I wrote about X" | Search, tags, Ask |
| "What should I look at again?" | Revisit |
| "Keep a backup" | Export and import (Markdown, JSON) |

## 6. Features and acceptance criteria

Status: **Done** means built and covered by the scripted tests. Device behaviour is listed separately in section 9.

### 6.1 Capture and notes (Done)
- Capture panel opens from the + button in every view, saves to Inbox, then closes.
- First line is the title. `#tags` and `[[links]]` are parsed. `- [ ]` makes a checklist.
- Pin a note. Daily note creates or opens "Daily YYYY-MM-DD".
- Delete shows an Undo toast.
- Backlinks ("Linked from") appear in each note.
- Accept: all of the above pass `tests/smoke.js`.

### 6.2 PARA organisation and triage (Done)
- Five folders with fixed colours (section 8).
- "Sort your inbox" shows one card at a time. Tapping a coloured tile moves it, with Undo. Skip leaves it. A seal stamp shows when done.
- Accept: moving, skipping and undo pass tests.

### 6.3 Ink pad (Done, device check pending)
- Full-screen page, pen pressure, eraser tool and eraser button, undo and redo, grid toggle, autosave after 1.2 s.
- Palm rejection turns on after the first pen touch and is remembered (`sb.pen`).
- Accept: stroke, eraser, undo and palm rejection pass simulated tests.

### 6.4 Brain view (Done)
- Force-directed graph: notes as circles coloured by folder, tags as hexagons, links as solid lines, suggested ideas as dashed lines.
- Pulses travel along links. Tap a node to open its sheet. Drag, pan, pinch zoom, double-tap to fit.
- Connect mode: drag from one note to another, or tap one then the other, to write a `[[link]]` with Undo.
- Search lights up matches. Folder filters and toggles for Ideas and Tags.
- Reduced motion gives a static layout.
- Accept: `tests/smoke2.js` and `tests/rm.js`.

### 6.5 Minimal layout (Done)
- Top bar: view switcher (Notes, Brain, Ask), search, filter, + button.
- Search, filters and capture stay hidden until tapped. Active filters show as removable chips.
- Brain fills the whole screen. Its tools sit behind one button.
- Revisit is one collapsed line. The top bar is hidden inside a note.
- Accept: layout checks in `tests/smoke3.js`.

### 6.6 Ask Claude (Done, needs the Claude runtime)
- Ask tab answers only from the user's notes, shows which notes it read, and makes cited titles tappable. Unknown titles show as plain text.
- Answer can be saved as an Inbox note tagged `#ai`.
- In a note: Write a takeaway (one sentence, 20 words max, applied on tap). Find links (up to 3 valid, new, non-self suggestions).
- In triage: Ask Claude highlights the best folder with a reason.
- Privacy line is always visible. Handwriting is never sent. First use asks for consent.
- Errors: rate limit shows a plain message. No access hides or explains the feature.
- Accept: `tests/smoke3.js` with a stubbed `sample`.

### 6.7 Backup (Done)
- Export as Markdown or JSON. Import restores notes. Copy fallback when the clipboard is blocked.

## 7. Platforms

| Platform | How | Storage | Claude features |
| --- | --- | --- | --- |
| Claude artifact | Slug `b4bcc77a-fd34-450d-8f26-37a936be81c3` | Per-user cloud plus local cache | Yes |
| Android APK | WebView wrapper, built by GitHub Actions, debug-signed | Phone only (`localStorage`) | Hidden |

## 8. Design requirements

- Palette from traditional Japanese colours. Paper `#FBF9F3` (kinari), ink `#0F2540` (kon), accent `#D93A1C` (shu).
- Folder colours: Inbox `#F5A900` yamabuki, Projects `#E95295` tsutsuji, Areas `#2FA56F` wakatake, Resources `#2EA9DF` tsuyukusa, Archive `#9A9A9E` nezumi. Pen and tags `#8B6FC0` fuji. Full dark theme.
- Layered stripe (kasane) on cards. Hanko seal motifs for done and record.
- Fonts: Zen Maru Gothic for display, Zen Kaku Gothic New for body.
- Minimalist: one memorable colour moment, everything else quiet.
- Motion answers a tap. No decorative loops except the brain graph and the thinking dots.

## 9. Quality requirements

- 44px minimum touch targets. Visible focus. Reduced motion honoured. Dark mode.
- Works with no network after fonts load (fonts fall back to system).
- No dependencies. One file.
- Untrusted text (notes, Claude answers) is always escaped.
- Not yet verified on real hardware: stylus pressure and palm rejection, animation feel, battery use on long Brain sessions, APK build and install.

## 10. Success measures

- Median time from opening the app to a saved note under 30 seconds.
- Inbox is empty or under 5 notes at the end of a week for an active user.
- At least 30 percent of notes have one or more links after a month.
- Ask answers cite at least one note in most replies.

These need a real user and a few weeks. There is no analytics in the app, so measure by hand or add opt-in counters later.

## 11. Risks

| Risk | Mitigation |
| --- | --- |
| Notes lost on APK uninstall | Backup export, shown in the app and README. Consider a reminder. |
| Claude answers cite wrong or invented notes | Only existing titles become links. Prompt says answer only from notes. |
| Large note sets slow the graph | Cap and sampling in graph data. Test at 500 notes (not yet done). |
| Single 135 KB file gets hard to edit | Section markers, surgical patch workflow, tests. Split only if it passes about 250 KB. |
| Debug-signed APK | Fine for personal use. Needs a release key for the Play Store. |

## 12. Roadmap

1. Save the brain layout between visits (asked, not chosen yet).
2. Test and tune with 300 to 500 notes.
3. Real-device pass: stylus, palm rejection, haptics.
4. Offline fonts bundled into the APK.
5. Release-signed APK and an in-app update note.
6. Optional sync for the APK (export to a file in cloud storage first).
7. Weekly review mode: three quiet notes plus Claude summary.

## 13. Open questions

- Should Ask be allowed to create links itself, or only suggest them?
- Should the APK bundle its own notes backup to a Downloads file on a schedule?
- Is a tablet layout (side-by-side Notes and Brain) worth building?
