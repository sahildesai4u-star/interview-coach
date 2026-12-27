# The front of proveo.in

Studio's design (studio.proveo.in) is now the front of the site maker, in `src/app/(front)`, with its parts in `src/front`.

- Two ways in: **build it yourself** (`/register`, `/login`) and **we build it for you** (`/enquire`).
- `src/front/studio.css` is Studio's own stylesheet, with `.stage` renamed to `.lstage` and `.mini` to `.pmini`, because the site maker uses those names for its drawings. `front.css` holds everything new. `faces.css` holds the lettering.
- `public/front/motion.js` moves things. It never changes the text of a React part, only its style, and tells the opening screen through the event `xp` whether the sample is closed, moving or open. Its address changes with its content (`MOTION_V` in next.config.ts).
- The pages about work done by hand and the two guides are plain words in `src/front/hand.ts`.
- `src/app/(app)/skin.css` puts the owner's pages in the same colours and lettering. Take out its import and they look as before.
- `scripts/front-pictures.mjs` draws the pictures again; `scripts/front-check.mjs` reads every front page of a running test copy: titles, links, structured data, picture words.
- `docs/studio-redirects.json` is where studio.proveo.in will lead once this is live. `tests/front.test.ts` checks that every address in it exists.
- On a test copy the enquiry form shows its last step and sends nothing.

## Before it goes live
1. `src/app/api/studio-enquiry/route.ts` in the interview app must accept `https://proveo.in`, and its email should stop saying "from studio.proveo.in". The form gets a 403 until then.
2. Add the redirects to `studio/vercel.json`, after proveo.in shows the new front. Keep `cbb86327679e8efd31146996d19b9cb1.txt`, `robots.txt` and `sitemap.xml` answering at studio.proveo.in, so that search engines can follow the move.
