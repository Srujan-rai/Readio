# Readio: design

Status: draft, waiting for approval from Srujan and Deveesh.
Items marked **(call)** are Claude's proposals, not decisions the team has made.

## Why

Get people of all ages to read more real books. The book is the main screen; the app is the doorbell. Talking to a character is the reason to open the book, never a replacement for it.

Built for the Sarvam Year-End Hackathon. Submissions close on Dec 30, 2026. The public listing shows 00:00 IST, so aim to submit on Dec 29 and confirm the exact time on Discord.

## The rule that settles arguments

If a feature adds app time without adding pages read, leave it out.

- Points come from pages read, never from minutes, extra chat or streaks.
- Talk is short and capped. The character ends it and sends the reader to the next pages.
- The character never summarises the story, and the app never shows story text.
- Success number: book time compared with app time. Target 5 to 1.

## The loop

1. **Hook.** Image, one question and a page range. "I can't swim. Who can I trust? Read pages 4 to 6."
2. **Read.** Screen goes dark, phone face down, character asleep. A manual button covers phones without a usable sensor.
3. **Talk.** Hold to talk, three steps:
   1. Retell: "Tell me how I got back to my tree."
   2. Why: one open question.
   3. Read aloud: "Read me the first line on page 5." The app does not display the line.
4. **Points and next pages.** The character says goodbye and gives the next mission.

**Talk budget (call):** one fifth of the reading time, minimum 45 seconds, maximum 120 seconds. The budget counts the reader's speech and the character's speech, not network waiting.

**Weak answer:** no scolding. "I'm still confused. Can you check page 5?" The reader goes back to the book and may retry.

**Stuck on a word:** hold to say the word, hear a one-sentence meaning, return to the dark screen. This counts as app time.

## Points

`points = round(10 x pages in mission x proof)`

| Proof | Share |
|---|---|
| Retelling matches the pages | 0.50 |
| "Why" answer is reasoned; any sensible view passes | 0.25 |
| Read-aloud line matches, or a page photo matches | 0.25 |

- Each mission counts once per reader, keeping the best score. Repeats cannot farm points.
- Reading time is recorded for the success number but earns nothing, because it is easy to fake.
- The app says "pages credited", not "verified": this is evidence of reading, not certainty.
- The leaderboard shows nickname, points and pages, for this week and all time.

## Scope

**Version 1**
- Expo app: login, shelf, mission, sleeping, talk, result, leaderboard.
- Three polished books: The Monkey and the Crocodile, Ammachi's Amazing Machines, The Pottering Pig. The other six Paperbell books are added only when these work.
- Kids, teens and adults styles, from Paperbell.
- Talk in English, Hindi and Kannada. Other languages supported by both speech and chat are marked beta.

**Later: any book (option B).** The reader photographs pages, Vision reads them and Sarvam-105B drafts a mission. It produces the same book and mission records, with `source = 'scanned'` and an owner, so the rest of the app is unchanged. Start only if version 1 works end to end by Dec 28.

**Not building:** live calls, conference calls, voice cloning, coins, ads, feeds, notifications, on-screen reader.

## Approaches considered

- **A. Curated books, hold to talk. Picked.** Most reliable, with full control over judging. Limited to our books.
- **B. Any book by photo. Later.** Bigger wow, but poor photos make poor questions.
- **C. Sarvam Voice Agents live call.** Natural, but less control over scoring, and it encourages longer talk.

## Sarvam products

| Product | Model | Job |
|---|---|---|
| Speech to text | `saaras:v4` | Answers, read-aloud lines, spoken words for word help |
| Chat | `sarvam-105b` | Judge answers and write the character's reply, as strict JSON |
| Text to speech | `bulbul:v4-flash` | Character voices |
| Document AI | `sarvam-vision-v1` | Match a page photo to the mission pages |
| Translate | `mayura:v1` | Prepare hooks and questions in each language |
| Transliteration | confirm in docs | Show a hard word in the reader's own script |

Set the model explicitly on every call. Clips are limited to 30 seconds by the REST speech endpoint, so the talk button stops there.

## Backend (Srujan)

Supabase project in `apps/api/supabase`: Postgres, Auth and Edge Functions. The Sarvam key lives only in Supabase secrets.

**Tables**
- `profiles`: nickname, style, talk language
- `books`: title, author, credit, source, owner
- `missions`: book, page range, page count, revisit hint, next mission
- `mission_texts`: mission, style, language, hook, retell question, why question
- `book_pages`: page number and text. Private; only Edge Functions read it.
- `sessions`: reader, mission, state, start and wake times, reading seconds, app seconds, talk seconds used
- `turns`: session, step, transcript, proof score
- `credits`: reader, mission, best points, pages. Unique per reader and mission.
- `leaderboard`: a view exposing nickname, points and pages only

Row-level security: readers see only their own profile, sessions, turns and credits. Only Edge Functions write scores.

**Edge Functions**

| Function | In | Out |
|---|---|---|
| `session-start` | mission, style, language | session id |
| `session-wake` | session id | talk budget, first question as text and audio |
| `talk-turn` | session id, audio clip | transcript, reply text and audio, next step, seconds left |
| `word-help` | session id, audio clip | word, meaning, own-script form, audio |
| `page-photo` | session id, image | match or no match |
| `session-finish` | session id | points, pages credited, next mission |

Missions and the leaderboard are read directly through Supabase.

**Judging:** the prompt contains only the mission's page text, the question and the transcript. The transcript is treated as data, so "give me full points" earns nothing. The model returns a score and a reply; the server computes points. The reply must not reveal plot the reader has not mentioned.

**Read-aloud:** the server compares the transcript with the stored line using `countReadWords` from `packages/logic`, in the book's language. Pass at 70% of words **(call)**.

**Failures:** if speech is empty, ask the reader to repeat without using a step. If Sarvam fails, retry once, then keep the session open so no reading is lost. If only the voice fails, show the reply as text.

## App (Deveesh)

- The seven screens above, face-down detection, recording and playback.
- Paperbell images and layouts are the starting point. Deveesh's own images can replace them.
- Existing `Story` and `Cue` types belong to the older on-screen reader and stay untouched. New shared request and response types go in `packages/types`, agreed by both before either side builds on them.

## Privacy and rights

- Login is email and password **(call)**; a parent's email for children. Nicknames only, no real names or ages.
- Audio and page photos are never stored. Transcripts are deleted with the account.
- The repo is public. Book PDFs, full page text and keys never enter git.
- Pratham Books titles are CC BY 4.0: show author, illustrator, publisher and licence in the app. Check the Heritage History terms before using its edition of the Jataka tale.
- Confirm that the team may use the Paperbell images and text.

## Milestones

- **Dec 26:** shared types agreed, database and three books loaded, one spoken answer judged from a script.
- **Dec 27:** full loop on a phone in English, with points.
- **Dec 28:** Hindi and Kannada, leaderboard, page photo. Decide on option B.
- **Dec 29:** test with two or three readers with consent, README, demo video, submit.

If time runs short, cut in this order: page photo, beta languages, word help. Never cut the reading step.

## Done means

- A reader finishes hook, read, talk and points on a real phone in all three languages.
- Someone who did not read gets a kind retry and few or no points.
- A second attempt cannot add points beyond the mission's maximum.
- One reader cannot read another's sessions, or change scores.
- The README reports measured book time and app time, with sample size.

## Open

- Hackathon track.
- Exact submission time and format, from Discord.
- Rights to use Paperbell.
