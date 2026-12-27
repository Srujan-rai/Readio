# Readio app: guide for Deveesh

What the backend and shared code give you, and what the app does with them. For `curl` examples of every endpoint, see [`apps/api/README.md`](../api/README.md). For the reasons behind it, see [`docs/design.md`](../../docs/design.md).

## Run it

```sh
pnpm install
cd apps/mobile
pnpm start        # scan the code with Expo Go, or press w for the browser
```

## What is built

Srujan made a first version of the main path on Dec 27, so that we have something to test. Change anything you like, or replace a screen with yours.

| Screen or part | File in `src/` |
|---|---|
| My books, language, badges, credits | `features/(library)/bookshelf/Bookshelf.tsx` |
| Hook and reading | `features/(reading)/mission/MissionScreen.tsx` |
| Talk and picture cards | `features/(reading)/talk/Talk.tsx` |
| Good night, read-aloud bonus, next pages | `features/(reading)/talk/GoodNight.tsx` |
| Steps of the talk, with tests | `features/(reading)/talk/talkFlow.ts` |
| Points and progress saved on the phone, with tests | `features/shared/` |
| Backend calls, recorder, voice | `services/` |
| Colours of each book | `theme/theme.ts` |

The whole path was tested in Chrome against the live backend, with a recorded voice in place of the microphone. The Android bundle builds. **It has not run on a real phone yet.**

Still to do:

1. Try it on Android and iPhone: recording, playing the voice, and going back.
2. Your character art and movement. `action` in each reply says what the puppet should do.
3. Hindi and Kannada for buttons and labels. Only the character's lines are translated now.
4. Parent area with consent and a PIN, then login and leaderboard.
5. Last, or skip: page photo and word help.

## What is ready

| Need | Use |
|---|---|
| Book data | `books` from `packs/index.ts`, typed as `Pack` in `packages/types` |
| Voice for the first lines | `packs/<book>/voice/`, see [below](#voice-files) |
| Judge the reader's answer | `POST /talk` |
| Picture cards | `POST /pick-card` |
| Bonus proof | `POST /read-aloud` or `POST /page-photo` |
| Meaning of a hard word | `POST /word-help` (English only) |
| Next pages to read | `nextMission` in `packages/logic` |
| My books and badges | `myBooks` in `packages/logic` |
| Login and leaderboard | Supabase, see the [backend guide](../api/README.md#login-and-leaderboard) |

Base URL: `https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1`. Request and reply types are in [`packages/types/src/api.ts`](../../packages/types/src/api.ts). Guests need no key.

**Not ready:**

- **Character art that moves.** `pictures` in `packs/index.ts` has a cover and a still character for each book, cropped from the CC BY books.
- **Hindi and Kannada for books 2 and 3.** `hook[language]` is missing until Srujan has checked the text, so hide a book when its first mission has no `hook` in the reader's language.

## One mission, screen by screen

1. **Hook.** Play `<mission>-hook.mp3`. Show `mission.hook[language]` and the page range.
2. **Read.** The character sleeps. No sound, no notifications. One button: "I have read it".
3. **Talk, correction.** Play `<mission>-wrong-idea.mp3` and show `mission.correction.wrongIdea[language]`. Record while the button is held, 25 seconds at most. Send to `/talk` with `step=correction` and `attempt=1`.
4. **Talk, question.** The reply already asks the question. Record again and send `step=question`, `attempt=1`.
5. **Good night.** Offer the read-aloud bonus, show the next pages once, then let the character sleep.

If a mission has no `correction`, such as *The Pottering Pig* `m3`, play `<mission>-question.mp3`, show `mission.question.text[language]` and start at step 4.

What to do with each `/talk` reply. Check from the top:

| Reply | Do this |
|---|---|
| `heard: false` | Play the reply and record again. Keep the same `attempt`. |
| `next: "trusted_adult"` | Play the reply and end the talk. No points, no next pages. |
| `next: "goodnight"` | Go to good night. |
| `next: "cards"` | Show the two `correction.cards`. Send the picked `eventId` to `/pick-card`. |
| `next: "continue"` with an `eventId` | The story is right. Go to the question. |
| `next: "continue"` with `eventId: null` | Record again with `attempt=2`. |

`/pick-card` replies the same way: `continue` goes to the question, `goodnight` ends the talk.

Play `speech` (MP3 in base64) and show `replyText`. When `speech` is `null`, show the text only. `action` tells the puppet what to do.

Errors come as `{ error }`:

| Error | Tell the reader |
|---|---|
| `try_again` | "Something went wrong. Try once more." |
| `daily_limit` | "Lalita is asleep for today. Keep reading your book!" Use the book's character name. |
| `language_not_ready` | Offer English. |
| `bad_request` | A bug in the app. Check the fields. |

## Voice files

The character's lines from before the reader speaks are ready as MP3 files, so they play at once and use no Sarvam credits. `/talk` and `/pick-card` send the voice for every later line.

```
packs/pottering-pig/voice/en-IN/m2-hook.mp3
packs/pottering-pig/voice/en-IN/m2-wrong-idea.mp3
packs/pottering-pig/voice/en-IN/m3-question.mp3    only when the mission has no wrong idea
```

*The Pottering Pig* has `en-IN`, `hi-IN` and `kn-IN`. The other two books have `en-IN`. Each book's `voice/lines.json` lists its files and their text.

[`packs/index.ts`](../../packs/index.ts) lists every book and voice for the app. A script makes it, so do not edit it.

```ts
import { books, pictures, voices } from "../../packs";   // adjust to where your file is

const sound = voices[`${packId}/${language}/${missionId}-hook`]; // undefined when there is no voice yet
```

## Points and progress

A mission is worth 10 points a page. For pages 14 to 17:

| Proof | Points |
|---|---|
| Correct on the first try | 24 |
| Correct on the second try or with cards | 12 |
| A reasoned answer to the question | 8 |
| Read-aloud or page photo, once | 8 |

Always show the `points` from the reply. Do not work them out in the app. Keep the best result for each proof; a repeat does not add points.

**A mission is finished when it has earned at least one point.** The server uses the same rule. Keep this list on the phone:

```ts
type FinishedMission = { packId: string; missionId: string };
```

- **Guest:** add the mission when any reply has `points` above 0.
- **Logged in:** the server saves it. Read the list back, for example on a new phone:

```ts
const { data } = await supabase.from("credits").select("pack_id, mission_id, points");
const finished = (data ?? []).map((row) => ({ packId: row.pack_id, missionId: row.mission_id }));
```

## My books and badges

```ts
import { myBooks, nextMission } from "@readio/logic";

const shelf = myBooks(books, finished);
// [{ packId, title, status, pagesRead, pagesTotal, badge }]

const next = nextMission(books, packId, finished, language);
// { packId, mission }, or null when everything is finished
```

- `status` is `"reading"`, `"finished"` or `"new"`. Show the lists as **Reading now**, **Finished** and **Not started**.
- `pagesRead` and `pagesTotal` count only pages that belong to a mission. Each page counts once.
- `badge` is `{ characterId, name }` when every page is read, or `null`. The reader collects the character: "You finished the book. Lalita is yours!"
- A finished book can still have a mission left. *The Pottering Pig* `m3` is reading the whole book aloud to someone, and `nextMission` still offers it.

Give no badges for time, streaks or opening the app. The goal is pages read, not app time.

## Rules to keep

- Never put the Sarvam key or the Supabase `service_role` key in the app.
- Never show `readAloud.line`. Say the page only, so the reader opens the book.
- Never show or summarise the story.
- Delete recordings and photos from the phone after sending them.

## Please confirm

- [ ] The contract in `packages/types/src/api.ts` works for you.
- [ ] After good night, the app shows the next pages once.
- [ ] My books has three lists, and the badge is the book's character.
