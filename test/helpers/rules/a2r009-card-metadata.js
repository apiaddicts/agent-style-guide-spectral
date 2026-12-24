const { card, realisticCard, largeSkills, findingsFor, without } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R009";

const findings = findingsFor(RULE);

const missing = (property) => `A2R009: Object must have required property "${property}"`;
const notString = (property) => `A2R009: "${property}" property type must be string`;
const tooShort = (property) => `A2R009: "${property}" property must not have fewer than 1 characters`;
const notArray = (property) => `A2R009: "${property}" property type must be array`;
const noItems = (property) => `A2R009: "${property}" property must not have fewer than 1 items`;

const okExample = (version) => realisticCard(version);
const failExample = (version) => without(realisticCard(version), "description");
const failExpected = () => [["", missing("description")]];

const structuralFail = (version) => [
  ["a card without name", without(realisticCard(version), "name"), [["", missing("name")]]],
  ["a card without defaultInputModes", without(realisticCard(version), "defaultInputModes"), [["", missing("defaultInputModes")]]],
  ["a card without defaultOutputModes", without(realisticCard(version), "defaultOutputModes"), [["", missing("defaultOutputModes")]]],
  ["an empty name", { ...realisticCard(version), name: "" }, [["name", tooShort("name")]]],
  ["a numeric name", { ...realisticCard(version), name: 42 }, [["name", notString("name")]]],
  ["an empty description", { ...realisticCard(version), description: "" }, [["description", tooShort("description")]]],
  ["a null description", { ...realisticCard(version), description: null }, [["description", notString("description")]]],
  ["empty defaultInputModes", { ...realisticCard(version), defaultInputModes: [] }, [["defaultInputModes", noItems("defaultInputModes")]]],
  ["defaultOutputModes as a string", { ...realisticCard(version), defaultOutputModes: "text/plain" }, [["defaultOutputModes", notArray("defaultOutputModes")]]],
];

const structuralOk = (version) => [
  ["a one-character name and description", { ...realisticCard(version), name: "A", description: "B" }],
  ["a single input and output mode", { ...realisticCard(version), defaultInputModes: ["text/plain"], defaultOutputModes: ["application/json"] }],
  ["modes that are not MIME types, which A2R016 checks", { ...realisticCard(version), defaultInputModes: ["text"], defaultOutputModes: ["json"] }],
  ["a blank description, which is still a string", { ...realisticCard(version), description: " " }],
];

const breakRelease = (doc) => {
  delete doc.defaultOutputModes;
  return [["", missing("defaultOutputModes")]];
};

const largeCard = (version) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, 600) });
  doc.defaultInputModes = [];
  return doc;
};
const largeExpected = () => [["defaultInputModes", noItems("defaultInputModes")]];

const versionCases = (version) =>
  version === "v0.1"
    ? [["description and the default modes are optional in v0.1 but required by this rule", without(realisticCard(version), "defaultInputModes"), [["", missing("defaultInputModes")]]]]
    : [["the skill modes do not replace the default ones", without(realisticCard(version), "defaultOutputModes"), [["", missing("defaultOutputModes")]]]];

const SPEC = { code: "A2R009", rule: RULE, title: "the Agent Card must declare name, description and the default modes", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, missing, notString, tooShort, notArray, noItems, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
