# Scrawl

A browser drawing party for 2–10 friends. React and Canvas handle the interface. The Cloudflare build serves the UI and rooms together. The Node build uses Socket.IO.

## Start

Use Node.js 24 and npm. Run these commands from the project folder.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173. Use a separate browser profile or an incognito window to play a second seat on one computer. A second tab in the same profile takes over the existing seat. Choose Solo studio to draw without a room.

For local development, run `npm run dev` and open the URL printed by Vite. The multiplayer server shares that port. No separate process on 4173 is needed. Use the same URL in every browser. A server restart clears active rooms.

## Playing

Create a room, share its link or six-character code, and set the round count, draw time and seats. Optional custom English prompts accept commas or newlines. Use three or more distinct prompts for custom-only games. Small custom pools repeat when exhausted. The host can lock an active game against new players. Joining mid-game permits immediate guesses and adds you to the drawing rotation next round.

The host can set word-choice time from 5 to 60 seconds in the lobby. It defaults to 15 seconds. Select one or more topics in Custom words & topics for a themed game. Topic packs recycle when exhausted. Custom-only mode overrides the topic filters. Hints reveal at 40% and 70% for five or more letters, plus 85% for eight or more. Correct guesses earn 100–500 based on remaining time. The artist earns up to 300 for coverage and 200 for speed. Ties use correct guesses then join order. Votes do not affect scores.

Correct guessers and the artist share a private conversation. Wrong guesses are red in the room chat. One-edit near misses are orange and correct answers green, both visible only to the sender. A gear marks the creator. Gold follows the score leader. Hold your own avatar for 450 ms to send an animated reaction to the room. Chat is limited to five messages in three seconds per player.

During a match, the last player left wins after any disconnect grace periods expire. Departures after the game ends leave the final standings unchanged.

Zoom up to 10× at the cursor with the mouse wheel, or pinch around a detail with two fingers. Pan with two fingers or a right or middle mouse drag. Reset returns to the full drawing. Use the 1 px size for fine lines. Zoom is local to the artist.

Pen P, brush B, pencil N, paintball A, eraser E (drag to rub out pixels, hold for 480 ms to remove one stroke), bucket G, mirror M, size [ and ], colors 1–9, undo Ctrl/Cmd+Z. Clear can be undone. Summaries compress pauses for replay. Save individual drawings as PNG or take a highlight sheet of up to six favorite drawings from the final results before the host resets.

## Verification

- `npm test` runs the game logic tests, including a simulated ten-seat, ten-round match.
- `npm run build` checks strict TypeScript and creates dist.
- `npm run e2e` needs a running default local server, a fresh production build and installed Chrome. It opens three independent Playwright contexts. Set SHOTS to an existing directory to capture screenshots.

## Cloudflare Workers

Run `npm run cf:dev` to build and serve Scrawl locally with Wrangler. Use its printed URL. Rebuild after client changes. To run the Chrome game test from a second PowerShell window, set `$env:BASE_URL="http://127.0.0.1:8787"` (adjust to match Wrangler) and run `npm run e2e`.

The Cloudflare build uses native WebSockets at /api/room/ and serves dist-cloudflare with SPA fallback for invite and support URLs. Each room uses a SQLite-backed Durable Object. Alarms drive timers, hints, reconnect grace and cleanup. The object stores game state, chat and strokes for hibernation and clears room data when empty or after an hour of inactivity. Monitor Workers and Durable Objects quotas, especially writes during drawing.

Run `npm run cf:build` and `npx wrangler deploy --dry-run` for a local packaging check. For a public release, sign in with `npx wrangler login`, confirm the account with `npx wrangler whoami`, and run `npm run cf:deploy`. The first deployment provisions the ROOMS binding through wrangler.jsonc. Share the resulting workers.dev URL. Keep credentials outside the project.

## Node hosting and limits

The server binds to loopback by default. Local invite links only work on this computer. For remote friends deploy the entire project to one persistent Node service that supports WebSockets. Set HOST to 0.0.0.0 and use the service's PORT. Build with npm ci and npm run build, start with npm start. Use a secure HTTPS address for all players. Static-only hosting cannot run the server.

Rooms, messages and drawings live in memory. Restarting the server loses rooms. A lost connection reserves a seat for 30 seconds from server detection. Leaving deliberately releases it immediately. Empty rooms and rooms inactive for an hour are discarded. Guest identity and preferences use browser storage. No third-party tracking or external font requests.

Designed for trusted groups. Treat invitation links as private. The host can remove someone, but this is not a permanent ban. Before opening a public service, add server-wide traffic and storage limits and load-test large galleries on the target host. No persistent accounts, automated content moderation or multi-server coordination.


## Support page

Open /support or follow the chai button on the home screen. The UPI QR is generated in your browser. Name and message are optional and encoded in the transaction note. They are not stored by the game. Payment apps can modify or drop notes. The 60-second timer hides the QR and link in Scrawl. It cannot revoke a saved QR or a transfer opened in an external app. The thank-you is user-triggered and does not verify payment.

Run node support-test.mjs against npm start to test the form, QR decoding and expiry in Chrome without sending money.

After the first full multiplayer match, a one-time chai invitation appears on the results screen. Its Close button and Escape unlock after five seconds. The support page opens in a separate tab. The prompt flag is stored in the browser under scrawl.firstGamePrompt. Solo practice, leaving early, joining a finished room and last-player wins do not trigger it.
