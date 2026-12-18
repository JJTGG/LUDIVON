import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assessOsRequirement } from "../src/lib/os-version.ts";

const data = JSON.parse(await readFile(new URL("../src/data/diagnostics.json", import.meta.url), "utf8"));
const followups = JSON.parse(await readFile(new URL("../src/data/diagnostic-followups.json", import.meta.url), "utf8"));
const intelligence = JSON.parse(await readFile(new URL("../src/data/game-intelligence.json", import.meta.url), "utf8"));
const troubleshooter = await readFile(new URL("../src/pages/troubleshooter/index.astro", import.meta.url), "utf8");

test("diagnostic preview remains explicitly draft", () => {
  assert.equal(data.status, "draft");
  assert.match(data.notice, /Research preview/i);
});

test("game identifiers are unique and every game has choices", () => {
  const ids = data.games.map((game) => game.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const game of data.games) {
    assert.ok(game.name);
    assert.ok(game.options.length > 0);
  }
});

test("every initial recommendation has an explicit reasoning basis", () => {
  const allowed = new Set([
    "official-guidance",
    "technical-reference",
    "controlled-comparison",
    "pattern-based-triage"
  ]);
  for (const game of data.games) {
    for (const option of game.options) {
      assert.ok(allowed.has(option.evidenceBasis), `${game.id} / ${option.label}`);
      for (const [platform, result] of Object.entries(option.platformResults ?? {})) {
        assert.ok(allowed.has(result.evidenceBasis), `${game.id} / ${option.label} / ${platform}`);
      }
    }
  }
});

test("all option source references resolve", () => {
  const sourceIds = new Set(data.sources.map((source) => source.id));
  for (const game of data.games) {
    for (const option of game.options) {
      assert.ok(option.title && option.body);
      assert.ok(option.sources.length > 0);
      for (const sourceId of option.sources) assert.ok(sourceIds.has(sourceId), sourceId);
    }
  }
});

test("all sources use unique identifiers, HTTPS URLs and structured classifications", () => {
  const ids = data.sources.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  const authorities = new Set(["game-publisher", "platform-provider", "platform-operator"]);
  const kinds = new Set([
    "technical-reference", "minimum-requirements", "support-portal", "error-reference",
    "access-guidance", "version-guidance", "service-status", "troubleshooting-guidance",
    "error-code-reference", "faq", "official-notice", "account-recovery",
    "official-news-feed", "account-support"
  ]);
  for (const source of data.sources) {
    assert.equal(new URL(source.url).protocol, "https:");
    assert.ok(source.publisher, source.id);
    assert.ok(authorities.has(source.authority), source.id);
    assert.ok(kinds.has(source.kind), source.id);
  }
});

test("troubleshooter visibly distinguishes evidence publisher and source kind", () => {
  assert.match(troubleshooter, /source\.publisher/);
  assert.match(troubleshooter, /source\.authority/);
  assert.match(troubleshooter, /source\.kind/);
  assert.match(troubleshooter, /evidence-source-meta/);
});

test("Roblox join errors remain distinct", () => {
  const roblox = data.games.find((game) => game.id === "roblox");
  const labels = roblox.options.map((option) => option.label);
  assert.ok(labels.some((label) => /266.*279/.test(label)));
  assert.ok(labels.includes("Error 267"));
  assert.ok(labels.includes("Error 524"));
  assert.ok(labels.includes("Error 280"));
});

test("no option instructs users to install unofficial tools", () => {
  for (const game of data.games) {
    for (const option of game.options) {
      assert.doesNotMatch(option.body, /install (an? )?unofficial/i);
    }
  }
});

test("every follow-up maps to an existing game symptom", () => {
  for (const [key, followup] of Object.entries(followups)) {
    const separator = key.indexOf("|");
    const gameId = key.slice(0, separator);
    const optionLabel = key.slice(separator + 1);
    const game = data.games.find((item) => item.id === gameId);
    assert.ok(game, `Unknown game in follow-up key: ${key}`);
    assert.ok(game.options.some((option) => option.label === optionLabel), `Unknown symptom in follow-up key: ${key}`);
    assert.ok(followup.question);
    assert.ok(followup.choices.length >= 2);
    for (const choice of followup.choices) {
      assert.ok(choice.label);
      assert.ok(choice.note);
      if (choice.result) {
        assert.ok(choice.result.title);
        assert.ok(choice.result.body);
        assert.ok(choice.result.evidenceLabel);
        assert.ok(new Set(["official-guidance", "technical-reference", "controlled-comparison", "pattern-based-triage"]).has(choice.result.evidenceBasis));
        assert.ok(choice.result.sources.length > 0);
        for (const sourceId of choice.result.sources) {
          assert.ok(data.sources.some((source) => source.id === sourceId), sourceId);
        }
      }
      for (const [platform, result] of Object.entries(choice.platformResults ?? {})) {
        assert.ok(platform);
        assert.ok(result.title && result.body && result.evidenceLabel);
        assert.ok(new Set(["official-guidance", "technical-reference", "controlled-comparison", "pattern-based-triage"]).has(result.evidenceBasis));
        assert.ok(result.sources.length > 0);
        for (const sourceId of result.sources) {
          assert.ok(data.sources.some((source) => source.id === sourceId), sourceId);
        }
      }
    }
  }
});

test("troubleshooter collects device, OS, game-version and symptom context", () => {
  for (const id of ["device-model", "os-version", "game-version", "extra-context"]) {
    assert.match(troubleshooter, new RegExp(`id="${id}"`));
  }
  assert.match(troubleshooter, /Your entries stay in this page and are not submitted to LUDIVON/);
  assert.match(troubleshooter, /does not verify your exact device, processor, memory, game build or expected performance/);
  assert.match(troubleshooter, /id="platform-select"/);
  assert.match(troubleshooter, /platformResults\?\.\[selectedPlatform\]/);
});

test("eFootball mobile minimum OS requirements are official and platform-specific", () => {
  const game = data.games.find((item) => item.id === "efootball");
  assert.equal(game.platformRequirements.Android.minimumOs, "7.0");
  assert.equal(game.platformRequirements.iOS.minimumOs, "15.0");
  for (const requirement of Object.values(game.platformRequirements)) {
    assert.ok(requirement.osLabel);
    assert.ok(requirement.additionalRequirements.length > 0);
    assert.ok(requirement.limitation);
    assert.ok(data.sources.some((source) => source.id === requirement.sourceId));
  }
  assert.equal(game.platformRequirements.Android.sourceId, "efootball-minimum-requirements");
  assert.equal(game.platformRequirements.iOS.sourceId, "efootball-minimum-requirements");
});

test("eFootball iOS fallback stays platform-correct when the follow-up is skipped", () => {
  const game = data.games.find((item) => item.id === "efootball");
  const option = game.options.find((item) => item.label === "Menus or matches stutter / frame rate drops");
  assert.ok(option.platformResults?.iOS);
  assert.ok(option.platformResults.iOS.sources.includes("apple-thermal-state"));
  assert.ok(option.platformResults.iOS.sources.includes("apple-thermal-critical"));
  assert.doesNotMatch(option.platformResults.iOS.body, /Android/);
  assert.match(troubleshooter, /selectedOption\.platformResults\?\.\[selectedPlatform\]/);
  assert.match(troubleshooter, /const guidance = selectedFollowupResult \?\?/);
});

test("Roblox Android minimum OS and graphics API requirements are evidence-backed", () => {
  const game = data.games.find((item) => item.id === "roblox");
  const requirement = game.platformRequirements.Android;
  assert.equal(requirement.minimumOs, "8.0");
  assert.equal(requirement.sourceId, "roblox-mobile-requirements");
  assert.ok(requirement.additionalRequirements.includes("The Android device must support OpenGL ES 3.0"));
  assert.match(requirement.limitation, /does not verify OpenGL ES support/i);
  assert.ok(data.sources.some((source) => source.id === requirement.sourceId));
  assert.equal(assessOsRequirement("Android 7.0", "Android", requirement.minimumOs).status, "below-minimum");
  assert.equal(assessOsRequirement("Android 8.0", "Android", requirement.minimumOs).status, "meets-minimum");
});

test("OS requirement comparison handles below, equal and above minimum versions", () => {
  assert.equal(assessOsRequirement("Android 6.0", "Android", "7.0").status, "below-minimum");
  assert.equal(assessOsRequirement("Android 7.0", "Android", "7.0").status, "meets-minimum");
  assert.equal(assessOsRequirement("Android 14.0.1", "Android", "7.0").status, "meets-minimum");
  assert.equal(assessOsRequirement("iPadOS 15.0", "iOS", "15.0").status, "meets-minimum");
  assert.equal(assessOsRequirement("iOS 17.2", "iOS", "15.0").status, "meets-minimum");
});

test("OS requirement comparison refuses missing, malformed and mismatched values", () => {
  assert.equal(assessOsRequirement("", "Android", "7.0").status, "not-provided");
  assert.equal(assessOsRequirement("Android 14 beta", "Android", "7.0").status, "unreadable");
  assert.equal(assessOsRequirement("Android 14", "iOS", "15.0").status, "platform-mismatch");
  assert.equal(assessOsRequirement("iOS 17.2", "Android", "7.0").status, "platform-mismatch");
});

test("troubleshooter displays OS requirement results and includes their source in handoff", () => {
  assert.match(troubleshooter, /assessOsRequirement/);
  assert.match(troubleshooter, /Published minimum OS check/);
  assert.match(troubleshooter, /requirementCheck\.sourceId/);
  assert.match(troubleshooter, /does not establish full device compatibility or smooth performance/);
  assert.match(troubleshooter, /PUBLISHED OS REQUIREMENT CHECK/);
  assert.match(troubleshooter, /device, processor, memory, game build or expected performance/);
});

test("troubleshooter renders optional follow-ups and skip path", () => {
  assert.match(troubleshooter, /diagnostic-followups/);
  assert.match(troubleshooter, /skip-followup/);
  assert.match(troubleshooter, /selectedFollowupNote/);
});


test("Roblox 266/279 follow-up choices produce distinct, source-backed branches", () => {
  const followup = followups["roblox|Error 266 or 279 / ID 17"];
  assert.ok(followup, "Roblox connection follow-up exists");
  const outcomes = followup.choices.map((choice) => choice.result);
  assert.equal(outcomes.length, 3);
  for (const outcome of outcomes) {
    assert.ok(outcome?.title);
    assert.ok(outcome?.body);
    assert.ok(outcome?.evidenceLabel);
    assert.ok(outcome.sources.length > 0);
    for (const sourceId of outcome.sources) {
      assert.ok(data.sources.some((source) => source.id === sourceId), sourceId);
    }
  }
  assert.equal(new Set(outcomes.map((outcome) => outcome.title)).size, outcomes.length);
  assert.match(outcomes[0].body, /second, unrelated experience/i);
  assert.match(outcomes[1].body, /different connection/i);
  assert.match(outcomes[2].body, /date and time/i);
});

test("Roblox 267, 524 and 280 branches remain distinct and source-backed", () => {
  const expected = [
    ["roblox|Error 267", 2, "roblox-267"],
    ["roblox|Error 524", 3, "roblox-524"],
    ["roblox|Error 280", 3, "roblox-280"]
  ];
  for (const [key, count, requiredSource] of expected) {
    const followup = followups[key];
    assert.ok(followup, `Missing follow-up: ${key}`);
    assert.equal(followup.choices.length, count);
    for (const choice of followup.choices) {
      assert.ok(choice.result?.title);
      assert.ok(choice.result?.body);
      assert.ok(choice.result?.evidenceLabel);
      assert.ok(choice.result.sources.includes(requiredSource));
      for (const sourceId of choice.result.sources) {
        assert.ok(data.sources.some((source) => source.id === sourceId), sourceId);
      }
    }
    assert.equal(new Set(followup.choices.map((choice) => choice.result.title)).size, count);
  }
  assert.match(followups["roblox|Error 267"].choices[0].result.body, /experience creator/i);
  assert.match(followups["roblox|Error 524"].choices[0].result.body, /private servers?/i);
  assert.match(followups["roblox|Error 280"].choices[0].result.body, /official (app )?store/i);
});

test("troubleshooter renders the selected follow-up branch rather than only its note", () => {
  assert.match(troubleshooter, /selectedFollowupResult = choice\.result/);
  assert.match(troubleshooter, /resultTitle\.textContent = guidance\.title/);
  assert.match(troubleshooter, /resultBody\.textContent = guidance\.body/);
  assert.match(troubleshooter, /\.\.\.guidance\.sources/);
  assert.match(troubleshooter, /result-evidence/);
  assert.match(troubleshooter, /formatEvidenceBasis/);
  assert.match(troubleshooter, /guidance\.evidenceBasis/);
  assert.match(troubleshooter, /Evidence basis:/);
});

test("eFootball performance guidance selects platform-appropriate thermal documentation", () => {
  const source = data.sources.find((item) => item.id === "apple-thermal-state");
  assert.ok(source);
  assert.equal(new URL(source.url).protocol, "https:");
  const followup = followups["efootball|Menus or matches stutter / frame rate drops"];
  assert.ok(followup);
  const branch = followup.choices[0];
  assert.ok(branch.result.sources.includes("android-thermal"));
  assert.ok(branch.platformResults?.iOS);
  assert.ok(branch.platformResults.iOS.sources.includes("apple-thermal-state"));
  assert.ok(branch.platformResults.iOS.sources.includes("apple-thermal-critical"));
  assert.doesNotMatch(branch.platformResults.iOS.body, /Android/);
  assert.match(troubleshooter, /Select whether you play on Android or iOS/);
});

test("troubleshooter does not transmit user-entered context", () => {
  assert.doesNotMatch(troubleshooter, /<form\b|fetch\s*\(|XMLHttpRequest|sendBeacon/);
});

test("troubleshooter uses optional device details in a local support handoff, not diagnosis claims", () => {
  assert.match(troubleshooter, /Where LUDIVON has a verified platform requirement, your operating-system version is checked only against the published minimum/);
  assert.match(troubleshooter, /function buildSupportSummary\(\)/);
  assert.match(troubleshooter, /Device model/);
  assert.match(troubleshooter, /Operating system/);
  assert.match(troubleshooter, /Game version/);
  assert.match(troubleshooter, /Additional observations/);
  assert.match(troubleshooter, /selectedFollowupLabel/);
  assert.match(troubleshooter, /source\.url/);
  assert.match(troubleshooter, /navigator\.clipboard\.writeText/);
  assert.match(troubleshooter, /Nothing is sent automatically/i);
  assert.match(troubleshooter, /not received these details/i);
});

test("support handoff remains local and does not add a submission endpoint", () => {
  assert.doesNotMatch(troubleshooter, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
  assert.match(troubleshooter, /readonly/);
  assert.match(troubleshooter, /role="status"/);
});


test("Roblox 268 and 277 have separate official-source decision paths", () => {
  const roblox = data.games.find((game) => game.id === "roblox");
  for (const [label, sourceId, count] of [["Error 268", "roblox-268", 3], ["Error 277", "roblox-277", 3]]) {
    const option = roblox.options.find((item) => item.label === label);
    assert.ok(option, `Missing Roblox option: ${label}`);
    assert.ok(option.sources.includes(sourceId));
    const followup = followups[`roblox|${label}`];
    assert.ok(followup);
    assert.equal(followup.choices.length, count);
    assert.equal(new Set(followup.choices.map((choice) => choice.result?.title)).size, count);
    for (const choice of followup.choices) {
      assert.ok(choice.result?.title);
      assert.ok(choice.result?.body);
      assert.ok(choice.result?.evidenceLabel);
      assert.ok(choice.result.sources.some((id) => option.sources.includes(id)));
      for (const id of choice.result.sources) assert.ok(data.sources.some((source) => source.id === id), id);
    }
  }
  assert.match(followups["roblox|Error 268"].choices[0].result.body, /security protections/i);
  assert.match(followups["roblox|Error 277"].choices[2].result.body, /do not infer thermal throttling/i);
});


test("Roblox no-code loading follow-up has distinct source-backed outcomes", () => {
  const followup = followups["roblox|No error code; loading fails"];
  assert.ok(followup);
  assert.equal(followup.choices.length, 3);
  assert.equal(new Set(followup.choices.map((choice) => choice.result?.title)).size, 3);
  for (const choice of followup.choices) {
    assert.ok(choice.result?.title);
    assert.ok(choice.result?.body);
    assert.ok(choice.result?.evidenceLabel);
    assert.ok(choice.result.sources.length > 0);
    for (const id of choice.result.sources) assert.ok(data.sources.some((source) => source.id === id), id);
  }
  assert.match(followup.choices[0].result.body, /second, unrelated experience/i);
  assert.match(followup.choices[1].result.body, /service status/i);
  assert.match(followup.choices[2].result.body, /app version/i);
});


test("Free Fire performance, heat, connectivity and crash paths have distinct sourced outcomes", () => {
  const game = data.games.find((item) => item.id === "free-fire");
  const expected = [
    ["Stuttering or unstable frame rate", "freefire-game-lag", 3],
    ["The phone gets hot and performance drops", "android-thermal", 3],
    ["High ping, lag or disconnections", "freefire-connection", 3],
    ["The game crashes, freezes or will not launch", "freefire-crashes", 3]
  ];
  for (const [label, sourceId, count] of expected) {
    const option = game.options.find((item) => item.label === label);
    assert.ok(option, `Missing Free Fire option: ${label}`);
    assert.ok(option.sources.includes(sourceId));
    const followup = followups[`free-fire|${label}`];
    assert.ok(followup);
    assert.equal(followup.choices.length, count);
    assert.equal(new Set(followup.choices.map((choice) => choice.result?.title)).size, count);
    for (const choice of followup.choices) {
      assert.ok(choice.result?.title);
      assert.ok(choice.result?.body);
      assert.ok(choice.result?.evidenceLabel);
      assert.ok(choice.result.sources.length > 0);
      for (const id of choice.result.sources) {
        assert.ok(option.sources.includes(id), `${label} does not declare ${id}`);
        assert.ok(data.sources.some((source) => source.id === id), id);
      }
    }
  }
  assert.match(followups["free-fire|High ping, lag or disconnections"].choices[1].result.body, /low-ping lag/i);
  assert.match(followups["free-fire|The game crashes, freezes or will not launch"].choices[1].result.body, /High FPS: Normal/i);
  assert.match(followups["free-fire|The phone gets hot and performance drops"].choices[2].result.body, /Stop gameplay/i);
});


test("eFootball Mobile categories have official, source-backed coverage", () => {
  const game = data.games.find((item) => item.id === "efootball");
  const expected = [
    ["Only during online matches", "efootball-faq", 3],
    ["Matches will not start or processing errors occur", "efootball-mobile-match-issues", 3],
    ["Menus or matches stutter / frame rate drops", "android-thermal", 3],
    ["The app crashes, freezes or will not launch", "efootball-crash-notice", 3],
    ["I cannot log in or recover my game data", "efootball-faq", 3]
  ];
  for (const [label, sourceId, count] of expected) {
    const option = game.options.find((item) => item.label === label);
    assert.ok(option, `Missing eFootball option: ${label}`);
    assert.ok(option.sources.includes(sourceId));
    const followup = followups[`efootball|${label}`];
    assert.ok(followup, `Missing eFootball follow-up: ${label}`);
    assert.equal(followup.choices.length, count);
    assert.equal(new Set(followup.choices.map((choice) => choice.result?.title)).size, count);
    for (const choice of followup.choices) {
      assert.ok(choice.result?.title);
      assert.ok(choice.result?.body);
      assert.ok(choice.result?.evidenceLabel);
      assert.ok(choice.result.sources.length > 0);
      for (const id of choice.result.sources) assert.ok(data.sources.some((source) => source.id === id), id);
    }
  }
});

test("eFootball guidance protects account data and distinguishes PvP connectivity", () => {
  const account = followups["efootball|I cannot log in or recover my game data"];
  assert.match(account.choices[0].result.body, /KONAMI ID is required when transferring between iOS and Android/i);
  assert.match(account.choices[1].result.body, /cannot be played simultaneously/i);
  assert.match(account.choices[2].result.body, /never share passwords or verification codes/i);
  assert.ok(account.choices[2].result.sources.includes("efootball-account-inquiry"));
  const match = followups["efootball|Only during online matches"];
  assert.match(match.choices[2].result.body, /Match History/i);
  assert.match(match.choices[2].result.body, /Abrupt match termination/i);
  assert.match(gameText(), /Repeated disconnections may lead to account restrictions/i);
});


test("game intelligence contains dated first-party release notices with explicit scope", () => {
  assert.equal(intelligence.schemaVersion, 1);
  assert.equal(intelligence.metadata.status, "research-preview");
  assert.equal(intelligence.metadata.asOf, "2026-12-18");
  assert.equal(intelligence.games.length, data.games.length);
  const freeFire = intelligence.games.find((game) => game.gameId === "free-fire");
  const efootball = intelligence.games.find((game) => game.gameId === "efootball");
  const roblox = intelligence.games.find((game) => game.gameId === "roblox");
  assert.equal(freeFire.releases[0].version, "OB56");
  assert.equal(freeFire.releases[0].publishedAt, "2026-12-16");
  assert.equal(freeFire.releases[0].status, "patch-notes-published");
  assert.equal(freeFire.releases[0].releaseDate, null);
  assert.equal(freeFire.releases[0].regionScope, "not-stated");
  assert.equal(efootball.releases[0].version, "v6.2.1");
  assert.equal(efootball.releases[0].releaseDate, "2026-12-17");
  assert.equal(efootball.releases[0].platformScope, "all-devices");
  assert.equal(efootball.releases[0].regionScope, "not-stated");
  assert.equal(roblox.releases.length, 0);
  assert.match(roblox.coverageNote, /does not mean Roblox has no recent update/i);
});

test("known issue records distinguish resolved notices from fixes that may only mitigate", () => {
  const efootball = intelligence.games.find((game) => game.gameId === "efootball");
  const resolved = efootball.issues.find((issue) => issue.id === "efootball-player-card-background-designs");
  const addressed = efootball.issues.find((issue) => issue.id === "efootball-player-card-animated-background-effects");
  assert.equal(resolved.status, "resolved");
  assert.equal(resolved.firstObservedAt, "2026-12-03");
  assert.equal(resolved.resolvedAt, "2026-12-11");
  assert.equal(resolved.publishedAt, "2026-12-14");
  assert.equal(resolved.fixedInVersion, "Live Update (version not stated)");
  assert.equal(addressed.status, "addressed");
  assert.equal(addressed.firstObservedAt, null);
  assert.equal(addressed.addressedAt, "2026-12-17");
  assert.equal(addressed.fixedInVersion, "v6.2.1");
  assert.match(addressed.summary, /does not state the originating game version/i);
  assert.ok(efootball.issues.every((issue) => issue.regionScope === "not-stated"));
});

test("game intelligence source references resolve to dated HTTPS first-party notices", () => {
  const sourceIds = new Set(intelligence.sources.map((source) => source.id));
  assert.equal(sourceIds.size, intelligence.sources.length);
  for (const source of intelligence.sources) {
    assert.equal(new URL(source.url).protocol, "https:");
    assert.equal(source.authority, "game-publisher");
    assert.equal(source.kind, "official-notice");
    assert.ok(source.publisher);
    assert.match(source.publishedAt, /^\\d{4}-\\d{2}-\\d{2}$/);
    assert.match(source.lastVerifiedAt, /^\\d{4}-\\d{2}-\\d{2}$/);
  }
  for (const game of intelligence.games) {
    for (const record of [...game.releases, ...game.issues]) {
      assert.ok(record.sourceIds.length > 0);
      for (const sourceId of record.sourceIds) assert.ok(sourceIds.has(sourceId), sourceId);
      assert.match(record.lastVerifiedAt, /^\\d{4}-\\d{2}-\\d{2}$/);
    }
  }
});

test("troubleshooter renders game intelligence using text nodes and official source links", () => {
  assert.match(troubleshooter, /id="game-intelligence"/);
  assert.match(troubleshooter, /id="game-intelligence-data"/);
  assert.match(troubleshooter, /function renderGameIntelligence\(gameId: string\)/);
  assert.match(troubleshooter, /renderGameIntelligence\(game\.id\)/);
  assert.match(troubleshooter, /document\.createElement\("article"\)/);
  assert.match(troubleshooter, /link\.textContent =/);
  assert.match(troubleshooter, /link\.rel = "noopener noreferrer"/);
  assert.match(troubleshooter, /freshnessLabel\(release\.lastVerifiedAt, "release"\)/);
  assert.match(troubleshooter, /freshnessLabel\(issue\.lastVerifiedAt, "issue"\)/);
  assert.doesNotMatch(troubleshooter, /innerHTML\s*=/);
});

function gameText() {
  return data.games.find((item) => item.id === "efootball").options.map((item) => item.body).join(" ");
}
