const { card, realisticCard, largeSkills, findingsFor, without } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R010";

const findings = findingsFor(RULE);

const mustExist = () => 'A2R010: "skills" property must exist';
const noItems = () => 'A2R010: "skills" property must not have fewer than 1 items';
const notArray = () => 'A2R010: "skills" property type must be array';

const withSkills = (version, skills) => ({ ...realisticCard(version), skills });

const okExample = (version) => realisticCard(version);
const failExample = (version) => withSkills(version, []);
const failExpected = () => [["skills", noItems()]];

const structuralFail = (version) => [
  ["a card without skills", without(realisticCard(version), "skills"), [["", mustExist()]]],
  ["skills null", withSkills(version, null), [["skills", notArray()]]],
  ["skills as an object", withSkills(version, { "route-planner": { name: "Route Planner" } }), [["skills", notArray()]]],
  ["skills as a string", withSkills(version, "route-planner"), [["skills", notArray()]]],
  ["a Skills key instead of skills", { ...without(realisticCard(version), "skills"), Skills: realisticCard(version).skills }, [["", mustExist()]]],
];

const structuralOk = (version) => [
  ["a single skill", withSkills(version, realisticCard(version).skills.slice(0, 1))],
  ["skills that are not objects, which the official schema checks", withSkills(version, ["route-planner"])],
  ["an empty skill object", withSkills(version, [{}])],
];

const breakRelease = (doc) => {
  doc.skills = [];
  return [["skills", noItems()]];
};

const largeCard = (version) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, 600) });
  doc.skills = Object.fromEntries(doc.skills.map((entry) => [entry.id, entry]));
  return doc;
};
const largeExpected = () => [["skills", notArray()]];

const versionCases = (version) => [["the realistic card of this version declares skills", realisticCard(version), []]];

const SPEC = { code: "A2R010", rule: RULE, title: "the Agent Card must declare at least one skill", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, mustExist, noItems, notArray, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
