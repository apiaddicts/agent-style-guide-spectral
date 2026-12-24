const { card, skill, realisticCard, largeSkills, findingsFor, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R012";

const findings = findingsFor(RULE);

const noDescription = () => "A2R012: Each skill must have a description different from its name.";

const described = (version, name, description) => {
  const shaped = skill(version, { id: "route-planner", name, description: "placeholder", tags: ["maps"], examples: ["Plan a route"] });
  if (description === undefined) delete shaped.description;
  else shaped.description = description;
  return realisticCard(version, { skills: [shaped] });
};

const okExample = (version) => realisticCard(version);
const failExample = (version) => {
  const doc = realisticCard(version);
  doc.skills[1].description = doc.skills[1].name;
  delete doc.skills[3].description;
  doc.skills[4].description = "";
  return doc;
};
const failExpected = () => [1, 3, 4].map((index) => [`skills.${index}`, noDescription()]).sort(byPathAndMessage);

const structuralFail = (version) => [
  ["a description equal to the name", described(version, "Route Planner", "Route Planner"), [["skills.0", noDescription()]]],
  ["no description", described(version, "Route Planner", undefined), [["skills.0", noDescription()]]],
  ["an empty description", described(version, "Route Planner", ""), [["skills.0", noDescription()]]],
  ["a null description", described(version, "Route Planner", null), [["skills.0", noDescription()]]],
  ["a false description", described(version, "Route Planner", false), [["skills.0", noDescription()]]],
  ["no description nor name", realisticCard(version, { skills: [{ id: "route-planner" }] }), [["skills.0", noDescription()]]],
];

const structuralOk = (version) => [
  ["a description that differs only in case", described(version, "Route Planner", "route planner")],
  ["a description that adds a dot", described(version, "Route Planner", "Route Planner.")],
  ["a blank description, which is not empty", described(version, "Route Planner", " ")],
  ["a long multi-line description", described(version, "Route Planner", "Plans routes.\nAvoids tolls on request.\nReturns ETA and distance.")],
  ["a card without skills", realisticCard(version, { skills: [] })],
];

const breakRelease = (doc) => {
  doc.skills[0].description = doc.skills[0].name;
  return [["skills.0", noDescription()]];
};

const largeCard = (version) => {
  const skills = largeSkills(version, 600).map((entry, index) => (index % 25 === 0 ? { ...entry, description: entry.name } : entry));
  return card(version, { name: "Enterprise Operations Agent", skills });
};
const largeExpected = () => Array.from({ length: 24 }, (_, step) => [`skills.${step * 25}`, noDescription()]).sort(byPathAndMessage);

const versionCases = (version) =>
  version === "v0.1"
    ? [["the skill description is optional in v0.1 but required by this rule", described(version, "Route Planner", undefined), [["skills.0", noDescription()]]]]
    : [["the descriptions of the realistic card pass", realisticCard(version), []]];

const SPEC = { code: "A2R012", rule: RULE, title: "each skill must have a description different from its name", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, noDescription, described, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
