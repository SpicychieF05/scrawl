![Scrawl mascot holding a paintbrush and palette](public/banner.png)

# Scrawl

**[Play Scrawl](https://scrawl-cm.pages.dev)** · [Support the developer](https://scrawl-cm.pages.dev/support)

Draw a clue, race to guess the word, then replay the best drawings. Scrawl runs in a desktop or mobile browser for 2–10 players. No sign-up required.

1. Choose a nickname and avatar, then select **Create room**.
2. Use the link icon to copy the invite URL or the copy icon to share just the six-character code.
3. Choose topics and timers, then start once a friend joins. On mobile, tap the chat bubble to guess while keeping the drawing in view.

For practice, open **Solo studio**. For a group, keep the invite private.

## Rebuild and publish on Cloudflare

Run these from the repository root with Node.js 24. Install dependencies after cloning or when the lockfile changes.

```sh
npm ci
npm test
npm run cf:build
npx wrangler deploy --dry-run
```

For a release, sign in once with `npx wrangler login` and check the account with `npx wrangler whoami`. Then run the following command. It rebuilds both the browser app and Worker before publishing.

```sh
npm run cf:deploy
```

Open [Scrawl](https://scrawl-cm.pages.dev) and create a room. The Pages address forwards to the Worker, so ordinary updates need no separate Pages deployment. See the [Pages guide](domain/README.md) for binding changes. For local Cloudflare testing use `npm run cf:dev`.

## Home Alone?

Choose **Home Alone?** below Join room for a private match against one to three bots. Pick Normal, Mid or High for each opponent. Higher levels guess sooner and more accurately. Each round gives everyone one drawing turn. Bots draw from 16 step-by-step sketches and simulate guesses from the answer, elapsed time and drawing progress. There is no image recognition or external AI service. You are the only host. Refreshing the tab ends the match.

## Room safety and controls

- Hold right-click on another avatar for 800 ms, or long-press on touch. Repeat to withdraw. Each vote lasts 60 seconds. At least three players must be online.
- When 60% of online players excluding the target vote to remove them (rounded up), play pauses for ten seconds. Any eligible player can select **Don’t** to cancel. Their name appears in the room and the target gets a two-minute cooldown.
- Unanimous **Kick** confirmation or timer expiry removes the player. The room blocks that guest token until match end. A new browser identity can bypass this protection. The host also has a separate lobby removal control.
- Hold your own avatar to tap or drag to a reaction. Hover over the speaker for volume on desktop and click it to mute. On phones tap the speaker and slide to zero to mute. Open **Settings** for reaction sounds and reduced motion.

## Sharing

Create an Instagram image from the [support page](https://scrawl-cm.pages.dev/support). Save the PNG and copy the caption or use the native share sheet when supported. Finish posting yourself. After a game, **Share match** creates a podium card with the top drawing when available. Check that everyone is happy sharing their names and art.

Read the [privacy page](https://scrawl-cm.pages.dev/privacy) or contact [Chirantan Mallick](mailto:connect.chirantan@gmail.com).

## Run locally

Use Node.js 24 and npm. Run these commands from the project folder.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173. Use a separate browser profile or an incognito window to play a second seat on one computer. A second tab in the same profile takes over the existing seat. Choose Solo studio to draw without a room.

For local development, run `npm run dev` and open the URL printed by Vite. The multiplayer server shares that port. No separate process on 4173 is needed. Use the same URL in every browser. A server restart clears active rooms.

## Game rules

Create a room, share its link or six-character code, and set the round count, draw time and seats. Optional custom English prompts accept commas or newlines. Choose 2–6 word options (default 3). Custom-only games require at least that many distinct prompts. Small custom pools repeat when exhausted. The host can lock an active game against new players. Joining mid-game permits immediate guesses and adds you to the drawing rotation next round.

The host can set word-choice time from 5 to 60 seconds in the lobby. It defaults to 15 seconds. Select one or more topics in Custom words & topics for a themed game. Topic packs recycle when exhausted. Custom-only mode overrides the topic filters. Hints reveal at 40% and 70% for five or more letters, plus 85% for eight or more. Correct guesses earn 100–500 based on remaining time. The artist earns up to 300 for coverage and 200 for speed. Ties use correct guesses then join order. Votes do not affect scores.

Correct guessers and the artist share a private conversation. Wrong guesses are red in the room chat. One-edit near misses are orange and correct answers green, both visible only to the sender. A gear marks the creator. Gold follows the score leader. Hold your own avatar for 450 ms to send an animated reaction to the room. Chat is limited to five messages in three seconds per player.

During a match, the last player left wins after any disconnect grace periods expire. Departures after the game ends leave the final standings unchanged.

## Drawing tools

Zoom up to 10× at the cursor with the mouse wheel, or pinch around a detail with two fingers. Pan with two fingers or a right or middle mouse drag. Reset returns to the full drawing. Use the 1 px size for fine lines. Zoom is local to the artist.

Pen P, brush B, pencil N, paintball A, eraser E (drag to rub out pixels, hold for 480 ms to remove one stroke), bucket G, mirror M, size [ and ], colors 1–0 and Shift+1–0, custom color C, sizes Q/W/R/T/Y/U, undo Z or Ctrl/Cmd+Z, clear Delete, reset zoom X, solo save S. Hold F2 to see the keys on the controls. Clear can be undone. Summaries compress pauses for replay. Save individual drawings as PNG or take a highlight sheet of up to six favorite drawings from the final results before the host resets.

## AI crawlers and source access

[robots.txt](public/robots.txt) asks listed AI crawlers to stay off the site. Other crawlers are asked to skip invite and API paths. The [server filter](crawler.ts) returns HTTP 403 for requests identifying themselves as listed crawlers on Cloudflare and the production Node server. The rules file remains readable. Update both lists together and run the tests.

These controls depend on the declared user agent. A client can omit or change it. Anyone who can play can inspect the JavaScript, artwork and network traffic the browser receives. Keep private game logic on the server, credentials outside the repository and production source maps out of public builds. Website rules cannot restrict copies from a public Git repository.

## Verification

- `node features.mjs` checks the guide, volume, party popper, share image and privacy page in desktop and mobile Chrome. Use a running server and set `BASE_URL` to override the default address.
- `npm test` runs the game logic tests, including a simulated ten-seat, ten-round match.
- `npm run build` checks strict TypeScript and creates dist.
- `npm run e2e` needs a running default local server, a fresh production build and installed Chrome. It opens three independent Playwright contexts. Set SHOTS to an existing directory to capture screenshots.

## Production hosting

[Cloudflare Pages](domain/README.md) forwards requests from scrawl-cm.pages.dev through the GAME service binding to the Scrawl Worker. The Worker checks requests before serving assets or opening room connections. All asset requests count toward Worker usage.

Run `npm run cf:dev` to build and serve Scrawl locally with Wrangler. Use its printed URL. Rebuild after client changes. To run the Chrome game test from a second PowerShell window, set `$env:BASE_URL="http://127.0.0.1:8787"` (adjust to match Wrangler) and run `npm run e2e`.

The Cloudflare build uses native WebSockets at /api/room/ and serves dist-cloudflare with SPA fallback for invite and support URLs. Each room uses a SQLite-backed Durable Object. Alarms drive timers, hints, reconnect grace and cleanup. The object stores game state, chat and strokes for hibernation and clears room data when empty or after an hour of inactivity. Monitor Workers and Durable Objects quotas, especially writes during drawing.

Run `npm run cf:build` and `npx wrangler deploy --dry-run` for a local packaging check. For a public release, sign in with `npx wrangler login`, confirm the account with `npx wrangler whoami`, and run `npm run cf:deploy`. The first deployment provisions the ROOMS binding through wrangler.jsonc. Share https://scrawl-cm.pages.dev. Keep credentials outside the project.

## Node hosting and limits

The server binds to loopback by default. Local invite links only work on this computer. For remote friends deploy the entire project to one persistent Node service that supports WebSockets. Set HOST to 0.0.0.0 and use the service's PORT. Build with npm ci and npm run build, start with npm start. Use a secure HTTPS address for all players. Static-only hosting cannot run the server.

Rooms, messages and drawings live in memory. Restarting the server loses rooms. A lost connection reserves a seat for 30 seconds from server detection. Leaving deliberately releases it immediately. Empty rooms and rooms inactive for an hour are discarded. Guest identity and preferences use browser storage. No third-party tracking or external font requests.

Designed for trusted groups. Treat invitation links as private. The host can remove someone, but this is not a permanent ban. Before opening a public service, add server-wide traffic and storage limits and load-test large galleries on the target host. No persistent accounts, automated content moderation or multi-server coordination.


## Support page

Open /support or follow the chai button on the home screen. The UPI QR is generated in your browser. Name and message are optional and encoded in the transaction note. They are not stored by the game. Payment apps can modify or drop notes. The 60-second timer hides the QR and link in Scrawl. It cannot revoke a saved QR or a transfer opened in an external app. The thank-you is user-triggered and does not verify payment.

Run node support-test.mjs against npm start to test the form, QR decoding and expiry in Chrome without sending money.

After the first full multiplayer match, a one-time chai invitation appears on the results screen. Its Close button and Escape unlock after five seconds. The support page opens in a separate tab. The prompt flag is stored in the browser under scrawl.firstGamePrompt. Solo practice, leaving early, joining a finished room and last-player wins do not trigger it.

## Inspiration

Scrawl is an independent drawing and guessing game inspired by skribbl.io. It is not affiliated with or endorsed by skribbl.io.

## Seasonal artwork and tab activity

Choose Christmas red and the Santa hat on any character to unlock the snowy homepage. Tap the ornaments to burst them. In December the optional support postcard includes a Christmas greeting and a wish for the upcoming year. Other months use a regular card. Names can be edited or hidden before exporting. The 1600 × 1200 PNG is generated locally and excludes payment information. It does not verify a transfer.

Live drawing updates the tab pencil at about 9 frames per second. Erasing, replay and reduced motion skip the animation. Background tabs may update less frequently.

## Editing the website

Open [site.ts](site.ts) at the project root. Change the values inside quotes and keep the property names. For example, edit `home.create` to rename Create room, `support.button` for the chai shortcut and `firstGame.message` for the invitation after a match. The guide and settings labels are at the bottom. Update guide instructions when renaming a control.

Use `links.game` for the public address used on share cards and social previews. Room invitations use the current server. Keep the six payment presets in ascending order, check the UPI recipient before publishing, and never put secrets in this public file.

Run `npm run dev` to preview edits. Rebuild and redeploy to publish them.

## Editing answers

- Human turns use `data/human/site-data.ts`. Edit the three difficulty arrays or the named packs. Keep each phrase in one quoted string.
- Bot turns in both modes use `data/bot/site-data.ts`. Every answer needs an ordered array of single-stroke SVG paths on a 100 × 100 grid. Start each path with M. An optional palette index from 0 to 19 followed by a space picks the ink.
- Use 2–28 lowercase English letters and spaces, with a single space between words. Run `npm test` to check the lists and stroke geometry. Rebuild and redeploy for live changes.
