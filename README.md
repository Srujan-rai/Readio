# Readio

**Read more real books. The book is the main screen; the app is the doorbell.**

Made for the Sarvam Year-End Hackathon, for readers of all ages.

1. **Hook.** A character from the book has a problem and names some pages: "Somebody broke the pots, and it was not me! Read pages 14 to 17."
2. **Read.** The reader opens the paper book. The app stays silent.
3. **Talk.** The character tells the story wrong. The reader puts it right, answers one question, and hears good night.
4. **Next pages.** The character names the next pages to read, in this book or a new one.

Points come from pages read and proof of reading, never from time in the app. The app never shows or summarises the story.

## Book time and app time

Each mission is designed for at most 30 seconds of hook and 90 seconds of talk. The rest is reading on paper. We have not timed real readers yet.

## Sarvam products

| Product | What it does here |
|---|---|
| Saaras v4 | Hears the reader in English, Hindi and Kannada |
| Prism | Checks safety and decides which story event the reader described |
| Sarvam-105B Conversations | Writes a short, happy English reply after a right answer |
| Bulbul v4 Flash | Speaks as the character |
| Vision | Reads a photo of a page as proof of reading |

*The Pottering Pig* works in all three languages. The other two books are in English for now.

## In this repo

| Folder | What it holds |
|---|---|
| `apps/mobile` | The Expo app and its [guide](apps/mobile/README.md) |
| `apps/api` | Backend guide, tests and live checks |
| `supabase` | Edge Functions and database |
| `packages` | Shared types and reading logic |
| `packs` | One folder for each book |
| `docs` | [Design](docs/design.md) and translations |

## Run the tests

You need Node 22.18 or newer, and pnpm. The tests are free and need no keys.

```sh
pnpm install
pnpm test
```

To call or deploy the backend, see [`apps/api/README.md`](apps/api/README.md).

## Privacy

We store and log no audio, photos or transcripts. Speech and photos go to Sarvam for processing. Sarvam Vision keeps the result of a page photo for a while. More in the [design](docs/design.md#privacy).

## Credits

All three books are published by Pratham Books on [StoryWeaver](https://storyweaver.org.in) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Readio added the missions, questions and word meanings.

- *The Pottering Pig*, written by Rohit Kulkarni, illustrated by Priya Kuriyan. © Pratham Books, 2018.
- *Ammachi's Amazing Machines*, written and illustrated by Rajiv Eipe. © Pratham Books, 2017.
- *Mouse in the House*, written by Sowmya Rajendran, illustrated by Tanaya Vyas. © Pratham Books, 2015.
