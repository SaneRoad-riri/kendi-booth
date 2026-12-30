# Kendi Booth

An online photobooth: four shots, live filters, face try-ons, candy stickers and two-place strips.

| Open | Filter | Try on | Strip | Save |
|---|---|---|---|---|
| ![Home](docs/1-home.jpg) | ![Live filters](docs/2-live-filters.jpg) | ![Try-ons](docs/3-try-on.jpg) | ![Strip](docs/4-strip.jpg) | ![Save](docs/5-save-share.jpg) |

- `index.html`: the whole site (no build step). Look for the LAYOUTS, SHAPES, CANDY, DECKS, FRAMES, FILTERS and PROPS lists to change things.
- `art.js`: the 3D artwork. Swap any picture for your own PNG or WebP data URI.
- `vendor/`: face-api (MIT) running in `face-worker.js`, tfjs-backend-wasm (Apache 2.0), gifenc (MIT), qrcode-generator (MIT).
- Friend links: the backend runs in the `study-buddies` Supabase project as table `kendi_rooms`, private bucket `kendi-halves`, edge function `kendi-booth` and hourly cron job `kendi-booth-sweep`. Friend links are deleted after 24 hours and shared strips after 7 days.

The Supabase key in `index.html` is the public anon key, which is meant to be visible. The table and bucket are closed to it; only the edge function can read them.
