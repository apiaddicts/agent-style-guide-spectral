const { card, realisticCard, largeSkills, findingsFor, without } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R007";
const PATTERN = "^[0-9]+([.][0-9]+){0,2}$";

const findings = findingsFor(RULE);

const notDefined = () => 'A2R007: "version" property must be defined';
const badVersion = (value) => `A2R007: "${value}" must match the pattern "${PATTERN}"`;

const versioned = (version, value) => ({ ...realisticCard(version), version: value });

const okExample = (version) => realisticCard(version);
const failExample = (version) => versioned(version, "v1.4.2");
const failExpected = () => [["version", badVersion("v1.4.2")]];

const structuralFail = (version) => [
  ["a card without version", without(realisticCard(version), "version"), [["", notDefined()]]],
  ["an empty version", versioned(version, ""), [["version", badVersion("")]]],
  ["four numeric parts", versioned(version, "1.2.3.4"), [["version", badVersion("1.2.3.4")]]],
  ["a semver pre-release", versioned(version, "1.2.3-rc.1"), [["version", badVersion("1.2.3-rc.1")]]],
  ["a semver build", versioned(version, "1.2.3+build.5"), [["version", badVersion("1.2.3+build.5")]]],
  ["a leading v", versioned(version, "v2"), [["version", badVersion("v2")]]],
  ["a word", versioned(version, "latest"), [["version", badVersion("latest")]]],
  ["surrounding spaces", versioned(version, " 1.2 "), [["version", badVersion(" 1.2 ")]]],
  ["a trailing dot", versioned(version, "1.2."), [["version", badVersion("1.2.")]]],
  ["a Version key instead of version", { ...without(realisticCard(version), "version"), Version: "1.0.0" }, [["", notDefined()]]],
];

const structuralOk = (version) => [
  ["one part", versioned(version, "1")],
  ["two parts", versioned(version, "1.2")],
  ["three parts", versioned(version, "10.20.30")],
  ["leading zeros", versioned(version, "0.0.1")],
  ["a non-string version, which only the official schema checks", versioned(version, 1)],
  ["a null version, which only the official schema checks", versioned(version, null)],
];

const breakRelease = (doc) => {
  doc.version = "1.x";
  return [["version", badVersion("1.x")]];
};

const largeCard = (version) => card(version, { name: "Enterprise Operations Agent", agentVersion: "2026.12.22.1", skills: largeSkills(version, 600) });
const largeExpected = () => [["version", badVersion("2026.12.22.1")]];

const versionCases = (version) => {
  if (version === "v1.0") {
    return [["the protocolVersion of supportedInterfaces is not the agent version", without(realisticCard(version), "version"), [["", notDefined()]]]];
  }
  if (version === "v0.1") return [["a v0.1 card carries only the agent version", realisticCard(version), []]];
  return [["protocolVersion is not the agent version", { ...without(realisticCard(version, { release: version === "v0.2" ? "0.2.6" : "0.3.0" }), "version") }, [["", notDefined()]]]];
};

const SPEC = { code: "A2R007", rule: RULE, title: "the Agent Card must declare a valid version", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, notDefined, badVersion, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
