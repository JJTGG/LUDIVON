import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../src/data/diagnostics.json", import.meta.url), "utf8"));
const followups = JSON.parse(await readFile(new URL("../src/data/diagnostic-followups.json", import.meta.url), "utf8"));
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

test("all sources use unique identifiers and HTTPS URLs", () => {
  const ids = data.sources.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const source of data.sources) assert.equal(new URL(source.url).protocol, "https:");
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
    }
  }
});

test("troubleshooter collects device, OS, game-version and symptom context", () => {
  for (const id of ["device-model", "os-version", "game-version", "extra-context"]) {
    assert.match(troubleshooter, new RegExp(`id="${id}"`));
  }
  assert.match(troubleshooter, /Your entries stay in this page and are not submitted to LUDIVON/);
  assert.match(troubleshooter, /does not claim device- or version-specific compatibility/);
});

test("troubleshooter renders optional follow-ups and skip path", () => {
  assert.match(troubleshooter, /diagnostic-followups/);
  assert.match(troubleshooter, /skip-followup/);
  assert.match(troubleshooter, /selectedFollowupNote/);
});

test("troubleshooter does not transmit user-entered context", () => {
  assert.doesNotMatch(troubleshooter, /<form\b|fetch\s*\(|XMLHttpRequest|sendBeacon/);
});
