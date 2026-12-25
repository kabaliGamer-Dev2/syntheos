import assert from "node:assert/strict";
import { parseJsonObject, sanitizeIdea, rankIdeas } from "../lib/sanitize.ts";
import { generateFallbackIdeas } from "../lib/fallback.ts";
import { classifyIntent } from "../lib/prompt.ts";

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (err) { fail++; console.log(`FAIL  ${name}`); console.log(`      ${err.message}`); }
}

test("parse: clean object", () => assert.deepEqual(parseJsonObject('{"a":1}'), { a: 1 }));
test("parse: fenced with json tag", () => assert.deepEqual(parseJsonObject('```json\n{"ideas":[]}\n```'), { ideas: [] }));
test("parse: fenced without tag", () => assert.deepEqual(parseJsonObject('```\n{"a":2}\n```'), { a: 2 }));
test("parse: preamble before fenced block", () => assert.deepEqual(parseJsonObject('Here is your plan:\n```json\n{"ideas":[{"title":"Test"}]}\n```\nHope it helps!'), { ideas: [{ title: "Test" }] }));
test("parse: think tags stripped", () => assert.deepEqual(parseJsonObject('<think>Thinking about {a: 1} braces and logic...</think>\n{"result":"ok"}'), { result: "ok" }));
test("parse: prose around object", () => assert.deepEqual(parseJsonObject('Here!\n{"a":3}\nDone.'), { a: 3 }));
test("parse: string-aware brace {\"a\":\"}\"}", () => assert.deepEqual(parseJsonObject('{"a":"}"}'), { a: "}" }));
test("parse: recover from invalid braces before valid JSON", () => assert.deepEqual(parseJsonObject('Note: {invalid brace here} but here is the object: {"valid":true}'), { valid: true }));
test("parse: top-level array is null", () => assert.equal(parseJsonObject("[1,2,3]"), null));
test("parse: unbalanced braces are null", () => assert.equal(parseJsonObject('{"a":1'), null));
test("parse: empty is null", () => assert.equal(parseJsonObject(""), null));
test("parse: stray closing brace in prose does not poison the scan", () =>
  assert.deepEqual(parseJsonObject('note: } then {"a":1}'), { a: 1 }));

test("sanitize: missing title -> null", () => assert.equal(sanitizeIdea({ domain: "x" }), null));
test("sanitize: whitespace title -> null", () => assert.equal(sanitizeIdea({ title: "   " }), null));
test("sanitize: ADVANCED -> advanced", () => assert.equal(sanitizeIdea({ title: "T", difficulty: "ADVANCED" }).difficulty, "advanced"));
test("sanitize: expert -> medium (default)", () => assert.equal(sanitizeIdea({ title: "T", difficulty: "expert" }).difficulty, "medium"));
test("sanitize: weeks 0 -> 6", () => assert.equal(sanitizeIdea({ title: "T", duration_weeks: 0 }).duration_weeks, 6));
test("sanitize: weeks -3 -> 6", () => assert.equal(sanitizeIdea({ title: "T", duration_weeks: -3 }).duration_weeks, 6));
test("sanitize: weeks null -> 6", () => assert.equal(sanitizeIdea({ title: "T", duration_weeks: null }).duration_weeks, 6));
test("sanitize: score 'abc' -> 0", () => assert.equal(sanitizeIdea({ title: "T", score: "abc" }).score, 0));
test("sanitize: missing domain -> general", () => assert.equal(sanitizeIdea({ title: "T" }).domain, "general"));
test("sanitize: features string -> list", () => assert.deepEqual(sanitizeIdea({ title: "T", features: "a, b, c" }).features, ["a", "b", "c"]));
test("sanitize: features numbers -> strings", () => assert.deepEqual(sanitizeIdea({ title: "T", features: [1, 2] }).features, ["1", "2"]));
test("sanitize: 300-char title -> 255", () => assert.equal(sanitizeIdea({ title: "x".repeat(300) }).title.length, 255));
test("sanitize: duration_weeks clamps to 52", () => assert.equal(sanitizeIdea({ title: "T", duration_weeks: 9999 }).duration_weeks, 52));
test("sanitize: score clamps to 0..10", () => {
  assert.equal(sanitizeIdea({ title: "T", score: 1e9 }).score, 10);
  assert.equal(sanitizeIdea({ title: "T", score: -5 }).score, 0);
});

const mk = (id, title) => ({ id, title, domain: "d", summary: "s", why_fits: "w", difficulty: "intermediate", duration_weeks: 8, score: 0, features: [], stack: [], skills_used: [], roadmap: [] });

test("rank: interests outrank skills (1.2 vs 0.8)", () => {
  const ranked = rankIdeas([mk("k", "react python web"), mk("i", "healthcare computer-vision screening")], ["healthcare", "computer-vision"], ["react", "python"]);
  assert.equal(ranked[0].id, "i");
});
test("rank: band thresholds", () => {
  const byId = Object.fromEntries(rankIdeas([mk("weak", "none"), mk("mod", "alpha beta"), mk("strong", "alpha beta gamma"), mk("excel", "alpha beta gamma delta epsilon")], ["alpha", "beta", "gamma", "delta", "epsilon"], []).map((i) => [i.id, i.fit.band]));
  assert.equal(byId.weak, "weak"); assert.equal(byId.mod, "moderate"); assert.equal(byId.strong, "strong"); assert.equal(byId.excel, "excellent");
});
test("rank: input not mutated", () => {
  const ideas = [mk("a", "alpha"), mk("b", "beta")];
  const before = JSON.stringify(ideas);
  rankIdeas(ideas, ["alpha"], []);
  assert.equal(JSON.stringify(ideas), before);
});

const fb = (weeks, count) => generateFallbackIdeas({ interests: [], skills: [], difficulty: "beginner", duration_weeks: weeks, count });
test("fallback: deterministic output", () => assert.deepEqual(fb(8, 3), fb(8, 3)));
test("fallback: respects count", () => assert.equal(fb(12, 2).length, 2));
test("fallback: roadmap scales with weeks", () => {
  const w4 = fb(4, 1)[0], w12 = fb(12, 1)[0];
  assert.ok(w12.roadmap.length >= w4.roadmap.length);
  assert.ok(/12/.test(w12.roadmap[w12.roadmap.length - 1]));
});
test("fallback: keeps every phase including testing for any timeline", () => {
  for (const weeks of [1, 3, 4, 8, 12]) {
    const roadmap = fb(weeks, 1)[0].roadmap;
    assert.ok(roadmap.some((line) => /testing/i.test(line)), `weeks=${weeks} lost the testing phase`);
    assert.ok(roadmap.some((line) => /requirements/i.test(line)), `weeks=${weeks} lost the requirements phase`);
  }
});
test("fallback: uses selected languages and skills in the stack", () => {
  const idea = generateFallbackIdeas({
    interests: ["Education"],
    skills: ["React"],
    languages: ["Python"],
    layers: ["Frontend"],
    difficulty: "beginner",
    duration_weeks: 4,
    count: 1,
  })[0];
  assert.ok(idea.stack.includes("Python"));
  assert.ok(idea.stack.includes("React"));
  assert.ok(idea.skills_used.includes("React"));
});

test("intent: keywords match whole words, not substrings", () => {
  assert.notEqual(classifyIntent("I sometimes struggle with testing"), "timeline");
  assert.equal(classifyIntent("I have a question about scope"), "scope");
  assert.equal(classifyIntent("Do I have enough time this semester?"), "timeline");
  assert.equal(classifyIntent("How should I prepare for the viva?"), "viva");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
