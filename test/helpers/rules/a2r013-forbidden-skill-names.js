const { card, skill, realisticCard, largeSkills, findingsFor, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R013";
const DEFAULT_PATTERN = "/^(test|foo|bar|thing|stuff|todo|tbd|example|sample)$/i";

const findings = findingsFor(RULE);

const forbidden = (name, pattern = DEFAULT_PATTERN) => `A2R013: "${name}" must not match the pattern "${pattern.replace(/\\/g, "\\\\")}"`;

const named = (version, ...names) =>
  realisticCard(version, { skills: names.map((name, index) => skill(version, { id: `skill-${index}`, name, description: `Skill number ${index}.`, tags: ["demo"], examples: ["Run it"] })) });

const okExample = (version) => realisticCard(version);
const failExample = (version) => {
  const doc = realisticCard(version);
  doc.skills[1].name = "TODO";
  doc.skills[3].name = "sample";
  return doc;
};
const failExpected = () => [["skills.1.name", forbidden("TODO")], ["skills.3.name", forbidden("sample")]];

const structuralFail = (version) => [
  ["every placeholder word", named(version, "test", "foo", "bar", "thing", "stuff", "todo", "tbd", "example", "sample"), ["test", "foo", "bar", "thing", "stuff", "todo", "tbd", "example", "sample"].map((name, index) => [`skills.${index}.name`, forbidden(name)])],
  ["a placeholder in capitals", named(version, "EXAMPLE"), [["skills.0.name", forbidden("EXAMPLE")]]],
  ["a placeholder in mixed case", named(version, "Test"), [["skills.0.name", forbidden("Test")]]],
];

const structuralOk = (version) => [
  ["a placeholder inside a longer name", named(version, "Test runner", "Example finder", "todo list")],
  ["a placeholder with surrounding spaces", named(version, " test ")],
  ["a plural placeholder", named(version, "samples")],
  ["a skill without name", realisticCard(version, { skills: [{ id: "test", description: "Test." }] })],
  ["a forbidden word in the id, which the rule does not check", realisticCard(version, { skills: [skill(version, { id: "test", name: "Route Planner", description: "Plans routes.", tags: ["test"], examples: ["test"] })] })],
];

const breakRelease = (doc) => {
  doc.skills[0].name = "tbd";
  return [["skills.0.name", forbidden("tbd")]];
};

const params = (version) => [
  ["an unanchored word", { notMatch: "beta" }, named(version, "Route planner beta", "Route planner"), [["skills.0.name", forbidden("Route planner beta", "beta")]]],
  ["a case-sensitive list", { notMatch: "^(TEST|DEMO)$" }, named(version, "TEST", "test", "DEMO"), [["skills.0.name", forbidden("TEST", "^(TEST|DEMO)$")], ["skills.2.name", forbidden("DEMO", "^(TEST|DEMO)$")]]],
  ["a pattern that matches nothing", { notMatch: "(?!)" }, named(version, "test", "todo"), []],
  ["a pattern that forbids digits", { notMatch: "/\\d/" }, named(version, "Route planner 2", "Route planner"), [["skills.0.name", forbidden("Route planner 2", "/\\d/")]]],
];

const largeCard = (version) => {
  const skills = largeSkills(version, 600).map((entry, index) => (index % 60 === 0 ? { ...entry, name: "stuff" } : entry));
  return card(version, { name: "Enterprise Operations Agent", skills });
};
const largeExpected = () => Array.from({ length: 10 }, (_, step) => [`skills.${step * 60}.name`, forbidden("stuff")]).sort(byPathAndMessage);

const versionCases = (version) => [["the names of the realistic card pass", realisticCard(version), []]];

const SPEC = { code: "A2R013", rule: RULE, title: "skill names must not match the configured forbidden pattern", findings, breakRelease, params, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, DEFAULT_PATTERN, findings, forbidden, named, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
