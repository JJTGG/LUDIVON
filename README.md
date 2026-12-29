# LUDIVON

**Independent mobile gaming support and compatibility intelligence.**

LUDIVON by TGG HUB helps mobile players understand game performance, diagnose common problems and find evidence-backed next steps.


[Live project](https://ludivon.vercel.app) · [Source](https://github.com/JJTGG/LUDIVON)

![LUDIVON public interface](docs/portfolio/ludivon-public-2026-12-29.jpg)

*Actual public deployment, captured 29 December 2026. The screenshot is not a mockup.*

## Platform surfaces

| Surface | Purpose |
| --- | --- |
| [Game guides](https://ludivon.vercel.app/game-guides/) | Game-specific support articles |
| [Android gaming](https://ludivon.vercel.app/android-gaming/) | General performance and device guidance |
| [Troubleshooter](https://ludivon.vercel.app/troubleshooter/) | Structured diagnostic research preview |
| [Search](https://ludivon.vercel.app/search/) | Search the editorial library |

```mermaid
flowchart LR
 A[Game and symptom] --> B[Focused follow-up]
 B --> C[Evidence-backed next checks]
 D[Curated notices and sources] --> C
 E[Editorial content] --> F[Pagefind search]
```

**Verification:** [Validation workflow](https://github.com/JJTGG/LUDIVON/actions/runs/50246814860) passed diagnostic tests, evidence validation, Astro checks and the site/search build on the audited main commit. Live homepage loaded; this does not establish device-level diagnostic accuracy.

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

## Version and known-issue intelligence

The troubleshooter includes a small, curated first-party notice register for game releases and publisher-acknowledged issues. It keeps the following facts separate:

- **Release/effective date** and **notice publication date** are distinct; a patch-note date is not automatically treated as a confirmed app-store rollout date.
- Platform and regional applicability are explicit. Unknown scope is recorded as `not-stated`, not silently expanded to global coverage.
- Issue states distinguish `active`, `addressed`, `resolved`, `historical`, and `unconfirmed`. A publisher-recorded mitigation is not automatically described as a complete resolution.
- Every record has a last-verification date. The preview flags records for review after 14 days for release notices or 7 days for issue notices.
- Each record links to a dated first-party source. The register is selective, not a live incident feed; an empty list does not prove that no issue exists.

The current snapshot is dated 18 December 2026. It records KONAMI's eFootball v6.2.1 notice, Garena's Free Fire OB56 patch-note publication, and two distinct eFootball Player Card notices with different resolution states. It does not claim that every regional rollout is complete or that any unlisted game has no current issues.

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
