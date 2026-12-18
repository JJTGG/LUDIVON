# LUDIVON

**Independent mobile gaming support and compatibility intelligence.**

LUDIVON by TGG HUB helps mobile players understand game performance, diagnose common problems and find evidence-backed next steps.

## Current product direction

The first product surface is a lightweight, no-account troubleshooter for Android/mobile games. The initial research-preview flows cover Free Fire, eFootball Mobile and Roblox.

The diagnostic content is explicitly marked draft. It is not a guaranteed diagnosis, and it must not be presented as independently reproduced unless testing evidence exists.

## Evidence standards

Each diagnostic source has structured provenance metadata:

- **Publisher:** the organisation responsible for the source.
- **Authority:** game publisher, platform provider, or platform operator.
- **Source kind:** such as minimum requirements, technical reference, troubleshooting guidance, service status, or account support.

The troubleshooter displays this classification beside each source link. This describes what a source is; it does not automatically prove the full diagnostic conclusion.

LUDIVON must keep separate evidence states:

- **Official documentation:** what a publisher or platform explicitly documents.
- **Technical reference:** general platform behaviour that may help explain a symptom, but does not prove the cause on a particular device.
- **Reproduced result:** a result obtained through a recorded test with a stated device, OS, game version, settings, and method.
- **Repeated report:** a recurring user-reported pattern with collection period, sample size, and limitations stated.
- **Pattern-based triage:** a cautious next check selected from the reported symptom pattern, not a confirmed cause.
- **General guidance:** a safe comparison or troubleshooting step that has not been established as a guaranteed fix.

Every diagnostic recommendation also carries a structured reasoning basis, separate from its cited source:

- `official-guidance`: a next step grounded in an explicit publisher or platform instruction.
- `technical-reference`: general platform behaviour that may explain a symptom but does not identify its cause on a specific device.
- `controlled-comparison`: a repeatable comparison that changes one condition at a time.
- `pattern-based-triage`: a cautious next check selected from the reported symptom pattern, without claiming a confirmed cause.
- `requirements-comparison`: a deterministic comparison between a user-supplied version and a published minimum requirement.

The AI layer, if added later, must preserve these classifications and their limitations. It may explain or retrieve evidence, but must not upgrade pattern-based triage into official guidance, reproduce results that were never run, or infer a device compatibility verdict from an OS-version check alone.

The current diagnostic catalogue is sourced from official documentation and technical references. It does not yet contain LUDIVON-reproduced benchmark results or a structured player-report dataset. Do not imply otherwise, or promote anecdotal reports into representative statistics.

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
