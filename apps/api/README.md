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
- `en-IN`, `hi-IN` and `kn-IN` are ready. A book without checked text in a language returns `language_not_ready`.
- Limits for each day: 100 calls from one network address and 500 in total. After that the reply is `daily_limit`.

## Login and leaderboard

Only for readers aged 18 or over who want the leaderboard. Use `@supabase/supabase-js` with the project URL and its public key.

```ts
await supabase.auth.signUp({ email, password });
await supabase.from("profiles").insert({ nickname, is_adult: true });    // 3 to 20 letters or numbers
const { data } = await supabase.rpc("leaderboard", { this_week: true }); // place, nickname, points, pages; works for guests
const { data: mine } = await supabase.from("credits").select();          // the reader's own points
```

- Ask "Are you 18 or over?" before sign-up. The database refuses a profile without it.
- When a reader is logged in, send `Authorization: Bearer <access token>` to `/talk`. The server saves the points, and `saved` in the reply says if that worked.
- Guests send nothing. Their points stay on the phone and do not move to an account later.

## Work on it

```sh
pnpm test                                                    # free, uses fake Sarvam replies
node --env-file=apps/api/.env apps/api/evals/talk.ts         # uses Sarvam credits; add 3 for three rounds, the most that fits in a minute
node apps/api/evals/accounts.ts                               # checks accounts on the real project; settings are listed in the file
pnpm supabase functions deploy talk --use-api                 # after `supabase login` and `supabase link`
```

`apps/api/.env` holds `SARVAM_API_KEY` and is never committed.
