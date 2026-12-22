const { card, skill, realisticCard, largeSkills, findingsFor, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R016";
const PATTERN = "^(application|audio|font|image|message|model|multipart|text|video)/[A-Za-z0-9.+*-]+$";

const findings = findingsFor(RULE);

const badMime = (index) => `A2R016: Invalid MIME type: "${index}" property must match pattern "${PATTERN}"`;
const notString = (index) => `A2R016: Invalid MIME type: "${index}" property type must be string`;

const withModes = (version, input, output = ["application/json"]) => ({ ...realisticCard(version), defaultInputModes: input, defaultOutputModes: output });

const okExample = (version) => realisticCard(version);
const failExample = (version) => {
  const doc = realisticCard(version);
  doc.defaultInputModes = ["text", "text/plain"];
  doc.skills[1] = { ...doc.skills[1], outputModes: ["application/json", "png"] };
  return doc;
};
const failExpected = () => [["defaultInputModes.0", badMime(0)], ["skills.1.outputModes.1", badMime(1)]].sort(byPathAndMessage);

const structuralFail = (version) => [
  ["a bare subtype", withModes(version, ["json"]), [["defaultInputModes.0", badMime(0)]]],
  ["an unregistered top-level type", withModes(version, ["chemical/x-pdb"]), [["defaultInputModes.0", badMime(0)]]],
  ["a wildcard top-level type", withModes(version, ["*/*"]), [["defaultInputModes.0", badMime(0)]]],
  ["a capitalised type", withModes(version, ["Text/plain"]), [["defaultInputModes.0", badMime(0)]]],
  ["a media type with parameters", withModes(version, ["text/plain; charset=utf-8"]), [["defaultInputModes.0", badMime(0)]]],
  ["an empty mode", withModes(version, ["text/plain"], [""]), [["defaultOutputModes.0", badMime(0)]]],
  ["a numeric mode", withModes(version, ["text/plain", 42]), [["defaultInputModes.1", notString(1)]]],
  ["a skill input mode", realisticCard(version, { skills: [skill(version, { id: "route-planner", name: "Route Planner", description: "Plans routes.", tags: ["maps"], examples: ["Plan"], inputModes: ["text/plain", "speech"] })] }), [["skills.0.inputModes.1", badMime(1)]]],
];

const structuralOk = (version) => [
  ["registered types with suffixes and vendor trees", withModes(version, ["application/vnd.api+json", "image/svg+xml", "audio/mpeg"], ["video/mp4", "font/woff2", "model/gltf-binary", "message/rfc822", "multipart/form-data"])],
  ["a subtype wildcard", withModes(version, ["image/*"], ["application/*"])],
  ["modes that are not lists, which A2R009 checks", withModes(version, "text/plain", "application/json")],
  ["skills without modes", realisticCard(version, { skills: [skill(version, { id: "route-planner", name: "Route Planner", description: "Plans routes.", tags: ["maps"], examples: ["Plan"] })] })],
];

const breakRelease = (doc) => {
  doc.defaultOutputModes = ["json"];
  return [["defaultOutputModes.0", badMime(0)]];
};

const largeCard = (version) => {
  const skills = largeSkills(version, 600).map((entry, index) => (index % 75 === 0 ? { ...entry, inputModes: ["text/plain", "csv"] } : entry));
  return card(version, { name: "Enterprise Operations Agent", skills });
};
const largeExpected = () => Array.from({ length: 8 }, (_, step) => [`skills.${step * 75}.inputModes.1`, badMime(1)]).sort(byPathAndMessage);

const versionCases = (version) => [["the modes of the realistic card pass", realisticCard(version), []]];

const SPEC = { code: "A2R016", rule: RULE, title: "input and output modes must be valid MIME types", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, badMime, notString, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
