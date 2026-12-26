# Readio: design

Agreed by Srujan (backend) and Deveesh (app). Replaces the first draft and merges Deveesh's build plan.
Submit by 6 PM on Dec 29, 2026.

## Why

Get people of all ages to read more real books. The book is the main screen; the app is the doorbell.

**The rule that settles arguments:** if a feature adds app time without adding pages read, leave it out.

## One mission, three steps

1. **Hook, 30 seconds.** The character has a problem and gives a page range. "Read pages 14 to 17. Find out who did it."
2. **Read, on paper.** The app is silent and the character sleeps.
3. **Talk, 90 seconds at most.** The character tells the story wrong, the reader corrects it, then the character asks one question and says good night.

- After good night, the character names the next pages once: first the rest of this book, then a new book. (Proposed by Srujan; Deveesh to confirm.)
- The app never shows or summarises the story.
- A wrong answer gets no scolding, only a page to look at again.
- After two unclear answers, the app shows two picture cards instead of asking for more speech.
- Optional bonus after the talk: read one line aloud from the paper book.

## People

- **All ages.** Children play through a parent area with consent and a PIN.
- **No login needed.** Guest progress stays on the phone. To protect our Sarvam credits, the server counts calls for one day against a scrambled code made from the network address. It never stores the address or anything the guest says.
- **Login only for the leaderboard**, for people 18 and over: email, password and a nickname.

## Points

10 points for each page in the mission, shared out by proof of reading:

| Proof | Share |
|---|---|
| Correcting the story | 60% on the first try, 30% on the second try or with picture cards |
| A reasoned answer to the question | 20% |
| Reading one line aloud | 20% |

Each mission counts once, keeping the best result. Time, extra talk and repeats earn nothing. The server awards leaderboard points.

## My books

Three lists: reading now, finished and not started. A mission is finished once it earns a point. A book is finished when its finished missions cover every page, and the reader then collects its character as a badge. There are no badges for time or streaks. (Proposed by Srujan; Deveesh to confirm.)

## How it works

The app sends one recording to `/talk` and gets one reply. The function keeps nothing between calls.

1. **Saaras v4** turns speech into text. Hindi and Kannada come back in English, because Prism judges English far more reliably.
2. **Prism** checks safety, checks that the reader is telling the story, and picks the event they described. In live tests Sarvam-105B could be talked into giving points, so it does not judge.
3. If the event is right, **Sarvam-105B Conversations** writes one short, happy reply in English. It sees only what the reader said and has 3 seconds. Every other reply is fixed text, and so are all Hindi and Kannada replies, because the written ones often made no sense.
4. **Bulbul v4 Flash** speaks the reply.

The models see only events from pages the reader has finished, so they cannot spoil the rest. A worrying answer always gets a fixed reply that points to a trusted adult.

Around the talk:

- **Read-aloud** and **page photo** (Sarvam Vision) both check for the first sentence on a chosen page. Either one earns the reading share.
- **Word help** hears a word and gives a fixed, checked meaning from the book pack. In trials the chat model invented a meaning for a made-up word.
- **Translate** and **Transliteration** draft text while we prepare a book. A fluent speaker checks it before readers see it.

## Contract

Types live in `packages/types`: `api.ts` for `/talk`, `pack.ts` for books. Change them only when both developers agree.

`POST /talk`, multipart: `audio` (25 seconds at most), `packId`, `missionId`, `language`, `step`, `attempt`.

| Reply field | Meaning |
|---|---|
| `heard` | `false` when there was no clear speech. Do not count the attempt. |
| `eventId` | The story event described, or `null` |
| `action` | What the puppet does |
| `replyText`, `speech` | The reply, and its MP3 in base64. `speech` is `null` if the voice failed; show the text. |
| `newWords` | Words from these pages worth showing |
| `next` | `continue`, `cards`, `goodnight` or `trusted_adult` |
| `points` | Points earned by this reply |
| `saved` | `true` when the points were added to a logged-in reader's account |

Errors: `bad_request`, `language_not_ready`, `daily_limit` (the credits limit for today is reached) and `try_again`.

On the `correction` step, `continue` with an `eventId` means move to the question. `continue` without one means try again.

Differences from Deveesh's first version: the MP3 comes inside the reply instead of from `/speech/:id`, and `step`, `heard` and `points` are new.

## Books

One folder per book: `packs/<book>/pack.json` and its art. No code is specific to one book. Order: *The Pottering Pig*, *Ammachi's Amazing Machines*, *Mouse in the House*. All three are CC BY 4.0 from Pratham Books; show the credit in the app.

## Privacy

- We store and log no audio, photos or transcripts. Sarvam Vision runs photos as jobs on its own servers and keeps the result there for a while.
- The Sarvam key stays in Supabase secrets.
- Sarvam's policy says its services are not directed to under-18s and need verifiable parental consent. Demo with adult voices. Ask Sarvam before any test with children or a release to families.
- Email confirmation is off for the hackathon. Turn it on before a real release, or people can sign up with an email that is not theirs.
- Turn off training on our data in Sarvam's account settings.

## If we are late

Cut in this order: page photo, word help, book 3, book 2. If a language fails the speech test, use picture cards for its answers. Never cut the reading step.

## Later

Any book, by photographing its pages. It produces the same `pack.json`. Not planned: live calls, voice cloning, coins, feeds, on-screen reader.
