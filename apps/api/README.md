# Readio backend

The code runs as Supabase Edge Functions in [`supabase/`](../../supabase). Tests and live checks are here.

## Call `/talk`

No login or key is needed.

```sh
curl https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/talk \
  -F packId=pottering-pig -F missionId=m2 -F language=en-IN \
  -F step=correction -F attempt=1 \
  -F "audio=@answer.m4a;type=audio/mp4"
```

- The fields and the reply are described in [`docs/design.md`](../../docs/design.md) and typed in [`packages/types/src/api.ts`](../../packages/types/src/api.ts).
- `speech` is an MP3 in base64. Save it to a file, then play it.
- Books: `pottering-pig` in `en-IN`, `hi-IN` and `kn-IN`. `ammachis-amazing-machines` and `mouse-in-the-house` in `en-IN` only for now.
- A book without checked text in a language returns `language_not_ready`.
- Limits for each day: 100 calls from one network address and 500 in total. After that the reply is `daily_limit`.

## After the talk

**Picture cards.** When `/talk` replies `next: "cards"`, show the mission's two cards. Send the picked card's `eventId`, which is `null` for the wrong one. The reply looks like `/talk`.

```sh
curl https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/pick-card \
  -d '{"packId":"pottering-pig","missionId":"m2","language":"en-IN","eventId":"cat-breaks-pots"}'
```

**Read-aloud bonus.** Ask the reader to read the mission's line: "Read me the first line on page 14." Take the page from `readAloud.page`. Never show `readAloud.line`, because the reader must open the book. The reply is `{ heard, passed, points, saved }`.

```sh
curl https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/read-aloud \
  -F packId=pottering-pig -F missionId=m2 -F "audio=@line.m4a;type=audio/mp4"
```

**Page photo.** Another way to earn the read-aloud bonus. Ask for a photo of page `readAloud.page`. It takes about 5 to 10 seconds, so show a waiting state. Send a JPEG or PNG of 3 MB at most. The reply is `{ readable, passed, points, saved }`.

```sh
curl https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/page-photo \
  -F packId=pottering-pig -F missionId=m2 -F "photo=@page.jpg;type=image/jpeg"
```

## Send the reader to the next pages

Do this after `next: "goodnight"`. `nextMission` gives the rest of this book first, then the next book. A mission is finished once it has earned a point. The [app guide](../mobile/README.md#my-books-and-badges) covers this list, My books and badges.

```ts
import { nextMission } from "@readio/logic";
const next = nextMission(books, packId, finished, language); // { packId, mission } or null
```

Show `next.mission.hook` and its pages once, then let the character sleep. Do not start another talk until the reader says they have read the pages.

## Stuck on a word

The reader wakes the character and says the word. The reply is `{ heard, word, meaning, inScript, speech }`. `word` is `null` when it is not in the book's list, and `meaning` then says so. English only for now.

```sh
curl https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/word-help \
  -F packId=pottering-pig -F missionId=m1 -F language=en-IN -F "audio=@word.m4a;type=audio/mp4"
```

## Login and leaderboard

Only for readers aged 18 or over who want the leaderboard. Use `@supabase/supabase-js` with the project URL and its public key.

```ts
await supabase.auth.signUp({ email, password });
await supabase.from("profiles").insert({ nickname, is_adult: true });    // 3 to 20 letters or numbers
const { data } = await supabase.rpc("leaderboard", { this_week: true }); // place, nickname, points, pages; works for guests
const { data: mine } = await supabase.from("credits").select();          // the reader's own points
```

- Ask "Are you 18 or over?" before sign-up. The database refuses a profile without it.
- When a reader is logged in, send `Authorization: Bearer <access token>` to `/talk`, `/pick-card`, `/read-aloud` and `/page-photo`. The server saves the points, and `saved` in the reply says if that worked.
- Guests send nothing. Their points stay on the phone and do not move to an account later.

## Work on it

```sh
pnpm test                                                    # free, uses fake Sarvam replies
node --env-file=apps/api/.env apps/api/evals/talk.ts         # uses Sarvam credits; add rounds and a book: `talk.ts 3 pottering-pig`
node apps/api/evals/accounts.ts                               # checks accounts on the real project; settings are listed in the file
node --env-file=apps/api/.env apps/api/voices/make.ts        # uses Sarvam credits; run after changing a hook or wrong idea
pnpm supabase functions deploy --use-api                 # after `supabase login` and `supabase link`
```

`apps/api/.env` holds `SARVAM_API_KEY` and is never committed.
