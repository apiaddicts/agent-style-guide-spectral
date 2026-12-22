const { card, skill, realisticCard, largeSkills, findingsFor, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R011";
const DEFAULT_PATTERN = "^[A-Za-z][A-Za-z0-9 _-]*$";

const findings = findingsFor(RULE);

const badName = (name, pattern = DEFAULT_PATTERN) => `A2R011: "${name}" must match the pattern "${pattern.replace(/\\/g, "\\\\")}"`;

const named = (version, ...names) =>
  realisticCard(version, { skills: names.map((name, index) => skill(version, { id: `skill-${index}`, name, description: `Skill number ${index}.`, tags: ["demo"], examples: ["Run it"] })) });

const okExample = (version) => realisticCard(version);
const failExample = (version) => {
  const doc = realisticCard(version);
  doc.skills[0].name = "1st Route Optimizer";
  doc.skills[2].name = "Travel Time (ETA)";
  doc.skills[3].name = "Traffic: incidents";
  return doc;
};
const failExpected = (version) => {
  const doc = failExample(version);
  return [0, 2, 3].map((index) => [`skills.${index}.name`, badName(doc.skills[index].name)]).sort(byPathAndMessage);
};

const structuralFail = (version) => [
  ["an empty name", named(version, ""), [["skills.0.name", badName("")]]],
  ["a leading space", named(version, " Route Planner"), [["skills.0.name", badName(" Route Planner")]]],
  ["a leading digit", named(version, "3D Map Builder"), [["skills.0.name", badName("3D Map Builder")]]],
  ["an accented letter", named(version, "Planificación de rutas"), [["skills.0.name", badName("Planificación de rutas")]]],
  ["a dot", named(version, "Route.Planner"), [["skills.0.name", badName("Route.Planner")]]],
  ["an emoji", named(version, "Route Planner 🚗"), [["skills.0.name", badName("Route Planner 🚗")]]],
  ["a slash", named(version, "Import/Export"), [["skills.0.name", badName("Import/Export")]]],
  ["a skill given as a string, which the native pattern function checks as a whole", realisticCard(version, { skills: ["Route Planner#1"] }), [["skills.0", badName("Route Planner#1")]]],
  ["several bad names among good ones", named(version, "Good name", "Bad#name", "Another good one", "Bad!"), [["skills.1.name", badName("Bad#name")], ["skills.3.name", badName("Bad!")]]],
];

const structuralOk = (version) => [
  ["letters, digits, spaces, hyphens and underscores", named(version, "Route Planner 2", "route_planner", "Route-Planner", "R")],
  ["a skill without name, which the official schema checks", realisticCard(version, { skills: [{ id: "route-planner", description: "Plans routes." }] })],
  ["a numeric name, which the native pattern function skips", named(version, 42)],
  ["a null name, which the native pattern function skips", named(version, null)],
];

const breakRelease = (doc) => {
  doc.skills[1].name = "Map (beta)";
  return [["skills.1.name", badName("Map (beta)")]];
};

const params = (version) => [
  ["a camelCase pattern", { match: "^[a-z][a-zA-Z0-9]*$" }, named(version, "routePlanner", "Route Planner"), [["skills.1.name", badName("Route Planner", "^[a-z][a-zA-Z0-9]*$")]]],
  ["a kebab-case pattern", { match: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$" }, named(version, "route-planner", "route_planner"), [["skills.1.name", badName("route_planner", "^[a-z][a-z0-9]*(-[a-z0-9]+)*$")]]],
  ["a case-insensitive literal", { match: "/^route/i" }, named(version, "ROUTE planner", "Map planner"), [["skills.1.name", badName("Map planner", "/^route/i")]]],
  ["an unanchored pattern", { match: "Planner" }, named(version, "Route Planner v2", "Route Optimizer"), [["skills.1.name", badName("Route Optimizer", "Planner")]]],
  ["a Unicode letter pattern", { match: "/^\\p{L}[\\p{L} ]*$/u" }, named(version, "Planificación de rutas", "Route 2"), [["skills.1.name", badName("Route 2", "/^\\p{L}[\\p{L} ]*$/u")]]],
];

const largeCard = (version) => {
  const skills = largeSkills(version, 600).map((entry, index) => (index % 40 === 0 ? { ...entry, name: `${entry.name} (v${index})` } : entry));
  return card(version, { name: "Enterprise Operations Agent", skills });
};
const largeExpected = (version) => {
  const doc = largeCard(version);
  return Array.from({ length: 15 }, (_, step) => [`skills.${step * 40}.name`, badName(doc.skills[step * 40].name)]).sort(byPathAndMessage);
};

const versionCases = (version) => [["the names of the realistic card pass", realisticCard(version), []]];

const SPEC = { code: "A2R011", rule: RULE, title: "each skill name must match the configured pattern", findings, breakRelease, params, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, DEFAULT_PATTERN, findings, badName, named, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
