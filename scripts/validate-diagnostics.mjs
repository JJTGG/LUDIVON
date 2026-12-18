import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../src/data/diagnostics.json", import.meta.url), "utf8"));
const sourceIds = new Set(data.sources.map((source) => source.id));
const followups = JSON.parse(await readFile(new URL("../src/data/diagnostic-followups.json", import.meta.url), "utf8"));
if (data.status !== "draft") throw new Error("Diagnostic content must remain draft until editorial approval.");
if (data.games.length < 3) throw new Error("Expected at least three game flows.");
const allowedAuthorities = new Set(["game-publisher", "platform-provider", "platform-operator"]);
const allowedEvidenceBases = new Set([
  "official-guidance",
  "technical-reference",
  "controlled-comparison",
  "pattern-based-triage"
]);
const allowedSourceKinds = new Set([
  "technical-reference",
  "minimum-requirements",
  "support-portal",
  "error-reference",
  "access-guidance",
  "version-guidance",
  "service-status",
  "troubleshooting-guidance",
  "error-code-reference",
  "faq",
  "official-notice",
  "account-recovery",
  "official-news-feed",
  "account-support"
]);

for (const source of data.sources) {
  if (!source.id || new URL(source.url).protocol !== "https:") throw new Error("Invalid evidence source.");
  if (!source.publisher || !allowedAuthorities.has(source.authority) || !allowedSourceKinds.has(source.kind)) {
    throw new Error(`Incomplete or unsupported evidence classification: ${source.id}`);
  }
}
for (const game of data.games) {
  if (!game.id || !game.options.length) throw new Error(`Invalid game flow: ${game.id}`);
  for (const option of game.options) {
    if (!option.title || !option.body || !option.sources.length) throw new Error("Incomplete diagnostic option.");
    if (!allowedEvidenceBases.has(option.evidenceBasis)) throw new Error(`Invalid evidence basis: ${game.id} / ${option.label}`);
    for (const id of option.sources) if (!sourceIds.has(id)) throw new Error(`Unknown source: ${id}`);
    for (const [platform, result] of Object.entries(option.platformResults ?? {})) {
      if (!allowedEvidenceBases.has(result.evidenceBasis)) throw new Error(`Invalid platform evidence basis: ${game.id} / ${option.label} / ${platform}`);
      const supportedPlatforms = (game.platform ?? "").split("/").map((value) => value.trim());
      if (!supportedPlatforms.includes(platform)) throw new Error(`Unsupported option platform: ${game.id} / ${platform}`);
      if (!result.title || !result.body || !result.evidenceLabel || !result.sources?.length) {
        throw new Error(`Incomplete platform-specific option: ${game.id} / ${option.label} / ${platform}`);
      }
      for (const id of result.sources) if (!sourceIds.has(id)) throw new Error(`Unknown platform-specific source: ${id}`);
    }
  }

  for (const [platform, requirement] of Object.entries(game.platformRequirements ?? {})) {
    const supportedPlatforms = (game.platform ?? "").split("/").map((value) => value.trim());
    if (!supportedPlatforms.includes(platform)) {
      throw new Error(`Requirement platform ${platform} is not listed for ${game.id}.`);
    }
    if (!/^\d+(?:\.\d+){0,2}$/.test(requirement.minimumOs)) {
      throw new Error(`Invalid minimum OS version for ${game.id} / ${platform}.`);
    }
    if (!requirement.osLabel || !requirement.limitation || !requirement.additionalRequirements?.length) {
      throw new Error(`Incomplete platform requirement for ${game.id} / ${platform}.`);
    }
    if (!sourceIds.has(requirement.sourceId)) {
      throw new Error(`Unknown platform requirement source: ${requirement.sourceId}`);
    }
  }
}
for (const [key, followup] of Object.entries(followups)) {
  if (!followup.question || !Array.isArray(followup.choices) || followup.choices.length < 2) {
    throw new Error(`Invalid follow-up tree: ${key}`);
  }
  for (const choice of followup.choices) {
    const results = [
      ...(choice.result ? [choice.result] : []),
      ...Object.values(choice.platformResults ?? {})
    ];
    if (!choice.label || !choice.note || results.length === 0) {
      throw new Error(`Incomplete follow-up choice: ${key} / ${choice.label}`);
    }
    for (const result of results) {
      if (!result.title || !result.body || !result.evidenceLabel || !result.sources?.length) {
        throw new Error(`Incomplete follow-up result: ${key} / ${choice.label}`);
      }
      if (!allowedEvidenceBases.has(result.evidenceBasis)) {
        throw new Error(`Invalid follow-up evidence basis: ${key} / ${choice.label}`);
      }
      for (const id of result.sources) {
        if (!sourceIds.has(id)) throw new Error(`Unknown follow-up source: ${id}`);
      }
    }
  }
}

console.log(`Validated ${data.games.length} draft game flows, ${data.sources.length} evidence sources and ${Object.keys(followups).length} follow-up trees.`);
