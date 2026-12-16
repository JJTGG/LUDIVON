# LUDIVON

**Independent mobile gaming support and compatibility intelligence.**

LUDIVON by TGG HUB helps mobile players understand game performance, diagnose common problems and find evidence-backed next steps.

## Current product direction

The first product surface is a lightweight, no-account troubleshooter for Android/mobile games. The initial research-preview flows cover Free Fire, eFootball Mobile and Roblox.

The diagnostic content is explicitly marked draft. It is not a guaranteed diagnosis, and it must not be presented as independently reproduced unless testing evidence exists.

## Evidence standards

Each recommendation links to its supporting source. Distinguish official documentation from independently reproduced findings, repeated player reports and general diagnostic guidance. Do not promote anecdotal reports into representative statistics.

## Safety and privacy

- No account or database is required for the preview.
- Selections remain in the browser page and are not submitted to LUDIVON.
- Do not recommend unofficial APKs, third-party boosters, unsafe device cooling or destructive account/device actions without clear warnings.
- Do not imply that one symptom proves one cause.

## Technology

- Astro and TypeScript
- Static-first site and Pagefind search
- Node.js 24 for CI

## Development

```sh
npm install
npm run test:diagnostics
npm run validate:diagnostics
npm run check
npm run build
```

## Indexing

The site remains noindex until public indexing is separately approved. The interactive troubleshooter is excluded from Pagefind and has an explicit noindex directive.

## Publisher

LUDIVON is an independent product from TGG HUB.
