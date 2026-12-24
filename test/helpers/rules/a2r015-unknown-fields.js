const { card, realisticCard, largeSkills, findingsFor, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R015";

const findings = findingsFor(RULE);

const unknown = (field) => `A2R015: Field not defined by the A2A specification: Property "${field}" is not expected to be here`;

const typeObject = (field) => `A2R015: Field not defined by the A2A specification: "${field}" property type must be object`;

const okExample = (version) => realisticCard(version);
const failExample = (version) => {
  const doc = realisticCard(version);
  doc.owner = "platform-team";
  doc.capabilities = { ...doc.capabilities, batching: true };
  doc.skills[1] = { ...doc.skills[1], priority: "high" };
  return doc;
};
const failExpected = () => [["", unknown("owner")], ["capabilities", unknown("batching")], ["skills.1", unknown("priority")]].sort(byPathAndMessage);

const structuralFail = (version) => [
  ["an x- extension at the root", { ...realisticCard(version), "x-team": "geo" }, [["", unknown("x-team")]]],
  ["a misspelled field", { ...realisticCard(version), defaultInputMode: ["text/plain"] }, [["", unknown("defaultInputMode")]]],
  ["a field with another case", { ...realisticCard(version), Skills: [] }, [["", unknown("Skills")]]],
  ["the ProtoJSON name of a field", { ...realisticCard(version), default_input_modes: ["text/plain"] }, [["", unknown("default_input_modes")]]],
  ["an unknown capability", { ...realisticCard(version), capabilities: { streaming: true, pushNotifications: true, websockets: true } }, [["capabilities", unknown("websockets")]]],
  ["an unknown skill field", { ...realisticCard(version), skills: [{ id: "route-planner", name: "Route Planner", owner: "geo" }] }, [["skills.0", unknown("owner")]]],
  ["capabilities that are not an object", { ...realisticCard(version), capabilities: true }, [["capabilities", typeObject("capabilities")]]],
  ["only the first unknown skill field of the list", { ...realisticCard(version), skills: [{ id: "a", name: "A", owner: "geo" }, { id: "b", name: "B", team: "maps" }] }, [["skills.0", unknown("owner")]]],
  ["a skill that is not an object", { ...realisticCard(version), skills: ["route-planner"] }, [["skills.0", typeObject("0")]]],
  ["the metadata of an agent framework", { ...realisticCard(version), metadata: { framework: "langgraph" } }, [["", unknown("metadata")]]],
];

const structuralOk = (version) => [
  ["every field of every version", { ...realisticCard(version), url: "https://agent.example.com/a2a", protocolVersion: "0.3.0", preferredTransport: "JSONRPC", additionalInterfaces: [], supportedInterfaces: [], iconUrl: "https://agent.example.com/icon.png", documentationUrl: "https://docs.example.com", authentication: { schemes: ["Bearer"] }, security: [], securityRequirements: [], supportsAuthenticatedExtendedCard: true, signatures: [] }],
  ["every capability of every version", { ...realisticCard(version), capabilities: { streaming: true, pushNotifications: true, stateTransitionHistory: false, extensions: [], extendedAgentCard: false, userArtifacts: false } }],
  ["every skill field of every version", { ...realisticCard(version), skills: [{ id: "a", name: "A", description: "B", tags: [], examples: [], inputModes: [], outputModes: [], security: [], securityRequirements: [] }] }],
  ["unknown fields inside provider, which the rule does not check", { ...realisticCard(version), provider: { organization: "Example", url: "https://example.com", team: "geo" } }],
];

const breakRelease = (doc) => {
  doc.environment = "production";
  return [["", unknown("environment")]];
};

const largeCard = (version) => {
  const skills = largeSkills(version, 600).map((entry, index) => (index % 50 === 0 ? { ...entry, owner: `team-${index}` } : entry));
  return card(version, { name: "Enterprise Operations Agent", skills });
};
const largeExpected = () => [["skills.0", unknown("owner")]];

const versionCases = (version) => {
  const releases = { "v0.1": "0.1.0", "v0.2": "0.2.6", "v0.3": "0.3.0", "v1.0": "1.1.0-rc" };
  return [[`the realistic card of ${releases[version]} has only specification fields`, realisticCard(version, { release: releases[version] }), []]];
};

const SPEC = { code: "A2R015", rule: RULE, title: "the Agent Card must not contain fields outside the A2A specification", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, unknown, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
