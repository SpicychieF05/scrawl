# Scrawl custom domain

Cloudflare Pages project `scrawl-cm` serves `scrawl-cm.pages.dev`. 

The Pages entry point forwards the original request through the GAME service binding to the scrawl Worker. This preserves the browser origin for WebSockets and room invites. Both hosts use the same Durable Objects. Browser preferences and session storage are separate for each host.

Run `npm run cf:deploy` from the project root for regular app updates. Only redeploy this folder if the forwarding code or binding changes. With the project's Wrangler version, run the following from this directory in PowerShell to explicitly target Pages.

```powershell
..\node_modules\.bin\wrangler.cmd pages deploy public --project-name scrawl-cm --branch main --force
```

Run the three-player test from the project root.

```powershell
$env:BASE_URL = "https://scrawl-cm.pages.dev"
npm run e2e
```

