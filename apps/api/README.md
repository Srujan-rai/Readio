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
- Only `en-IN` is ready. Hindi and Kannada return `language_not_ready` until their text is checked.
- Limits for each day: 100 calls from one network address and 500 in total. After that the reply is `daily_limit`.

## Work on it

```sh
pnpm test                                                    # free, uses fake Sarvam replies
node --env-file=apps/api/.env apps/api/evals/talk.ts         # uses Sarvam credits
pnpm supabase functions deploy talk --use-api                 # after `supabase login` and `supabase link`
```

`apps/api/.env` holds `SARVAM_API_KEY` and is never committed.
