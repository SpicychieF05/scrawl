# Scrawl custom domain

Cloudflare Pages project `scrawl` serves `scrawl-amq.pages.dev`. The requested custom hostname is `scrawl.is-a.software`. It needs a DNS-only CNAME for `scrawl` pointing at `scrawl-amq.pages.dev` in the is-a.software dashboard.

The Pages entry point forwards the original request through the GAME service binding to the scrawl Worker. This preserves the browser origin for WebSockets and room invites. Both hosts use the same Durable Objects. Browser preferences and session storage are separate for each host.

Run `npm run cf:deploy` from the project root for regular app updates. Only redeploy this folder if the forwarding code or binding changes. With the project's Wrangler version, run the following from this directory in PowerShell to explicitly target Pages.

```powershell
..\node_modules\.bin\wrangler.cmd pages deploy public --project-name scrawl --branch main --force
```

Check the custom domain status in Cloudflare Pages and run the three-player test from the project root after DNS activation.

```powershell
$env:BASE_URL = "https://scrawl.is-a.software"
npm run e2e
```
