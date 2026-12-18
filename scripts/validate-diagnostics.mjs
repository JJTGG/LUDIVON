import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../src/data/diagnostics.json", import.meta.url), "utf8"));
const sourceIds = new Set(data.sources.map((source) => source.id));
const followups = JSON.parse(await readFile(new URL("../src/data/diagnostic-followups.json", import.meta.url), "utf8"));
const intelligence = JSON.parse(await readFile(new URL("../src/data/game-intelligence.json", import.meta.url), "utf8"));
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

const intelligenceGameIds = new Set(data.games.map((game) => game.id));
const intelligenceSourceIds = new Set();
const intelligenceIssueStatuses = new Set(["active", "addressed", "resolved", "historical", "unconfirmed"]);
const intelligenceReleaseStatuses = new Set(["available", "patch-notes-published", "historical", "unconfirmed"]);
const validDate = (value) => typeof value === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
const requireDate = (value, label, nullable = false) => {
  if (nullable && value === null) return;
  if (!validDate(value)) throw new Error(`Invalid intelligence date: ${label}`);
};
if (intelligence.schemaVersion !== 1 || intelligence.metadata?.status !== "research-preview") {
  throw new Error("Unsupported game-intelligence schema or publication status.");
}
requireDate(intelligence.metadata.asOf, "metadata.asOf");
for (const key of ["releaseReviewIntervalDays", "issueReviewIntervalDays"]) {
  if (!Number.isInteger(intelligence.metadata.freshnessPolicy?.[key]) || intelligence.metadata.freshnessPolicy[key] < 1) {
    throw new Error(`Invalid intelligence freshness policy: ${key}`);
  }
}
if (!intelligence.metadata.scopeNote || !Array.isArray(intelligence.sources) || !Array.isArray(intelligence.games)) {
  throw new Error("Incomplete game-intelligence metadata.");
}
for (const source of intelligence.sources) {
  if (!source.id || intelligenceSourceIds.has(source.id) || new URL(source.url).protocol !== "https:") {
    throw new Error(`Invalid or duplicate game-intelligence source: ${source.id}`);
  }
  intelligenceSourceIds.add(source.id);
  if (!source.title || !source.publisher || source.authority !== "game-publisher" || source.kind !== "official-notice") {
    throw new Error(`Unsupported game-intelligence source classification: ${source.id}`);
  }
  requireDate(source.publishedAt, `${source.id}.publishedAt`);
  requireDate(source.lastVerifiedAt, `${source.id}.lastVerifiedAt`);
  if (source.lastVerifiedAt > intelligence.metadata.asOf) throw new Error(`Source verification date is after snapshot: ${source.id}`);
}
const intelligenceIds = new Set();
for (const game of intelligence.games) {
  if (!intelligenceGameIds.has(game.gameId) || intelligenceIds.has(game.gameId)) {
    throw new Error(`Unknown or duplicate intelligence game: ${game.gameId}`);
  }
  intelligenceIds.add(game.gameId);
  if (!game.name || !game.coverageNote || !Array.isArray(game.releases) || !Array.isArray(game.issues)) {
    throw new Error(`Incomplete intelligence game record: ${game.gameId}`);
  }
  for (const release of game.releases) {
    if (!release.id || intelligenceIds.has(release.id) || !release.version || !intelligenceReleaseStatuses.has(release.status)) {
      throw new Error(`Invalid release record: ${game.gameId}`);
    }
    intelligenceIds.add(release.id);
    requireDate(release.releaseDate, `${release.id}.releaseDate`, true);
    requireDate(release.publishedAt, `${release.id}.publishedAt`);
    requireDate(release.lastVerifiedAt, `${release.id}.lastVerifiedAt`);
    if (release.lastVerifiedAt > intelligence.metadata.asOf || !release.platformScope || !release.regionScope || !release.note) {
      throw new Error(`Incomplete release scope or freshness: ${release.id}`);
    }
    if (!Array.isArray(release.sourceIds) || !release.sourceIds.length || release.sourceIds.some((id) => !intelligenceSourceIds.has(id))) {
      throw new Error(`Unknown release source: ${release.id}`);
    }
    if (release.status === "available" && !release.releaseDate) throw new Error(`Available release lacks a release date: ${release.id}`);
  }
  for (const issue of game.issues) {
    if (!issue.id || intelligenceIds.has(issue.id) || !issue.title || !intelligenceIssueStatuses.has(issue.status)) {
      throw new Error(`Invalid known-issue record: ${game.gameId}`);
    }
    intelligenceIds.add(issue.id);
    requireDate(issue.firstObservedAt, `${issue.id}.firstObservedAt`, true);
    requireDate(issue.publishedAt, `${issue.id}.publishedAt`);
    requireDate(issue.addressedAt, `${issue.id}.addressedAt`, true);
    requireDate(issue.resolvedAt, `${issue.id}.resolvedAt`, true);
    requireDate(issue.lastVerifiedAt, `${issue.id}.lastVerifiedAt`);
    if (issue.lastVerifiedAt > intelligence.metadata.asOf || !issue.summary || !issue.platformScope || !issue.regionScope || !issue.affectedVersion) {
      throw new Error(`Incomplete known-issue evidence or scope: ${issue.id}`);
    }
    if (issue.status === "resolved" && !issue.resolvedAt) throw new Error(`Resolved issue lacks a resolution date: ${issue.id}`);
    if (issue.status === "addressed" && !issue.addressedAt) throw new Error(`Addressed issue lacks an addressed date: ${issue.id}`);
    if (!Array.isArray(issue.sourceIds) || !issue.sourceIds.length || issue.sourceIds.some((id) => !intelligenceSourceIds.has(id))) {
      throw new Error(`Unknown known-issue source: ${issue.id}`);
    }
  }
}
if (intelligence.games.length !== data.games.length) throw new Error("Every diagnostic game must have an explicit intelligence-coverage record.");

console.log(`Validated ${data.games.length} draft game flows, ${data.sources.length} evidence sources, ${Object.keys(followups).length} follow-up trees and ${intelligence.games.length} game-intelligence records.`);
