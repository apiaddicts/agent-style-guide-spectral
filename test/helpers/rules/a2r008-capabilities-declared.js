const { card, realisticCard, largeSkills, findingsFor, without } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R008";

const findings = findingsFor(RULE);

const mustExist = () => 'A2R008: "capabilities" property must exist';
const notObject = () => 'A2R008: "capabilities" property type must be object';
const required = (name) => `A2R008: "capabilities" property must have required property "${name}"`;
const notBoolean = (name) => `A2R008: "${name}" property type must be boolean`;

const withCapabilities = (version, capabilities) => ({ ...realisticCard(version), capabilities });

const okExample = (version) => realisticCard(version);
const failExample = (version) => withCapabilities(version, { ...realisticCard(version).capabilities, streaming: "true" });
const failExpected = () => [["capabilities.streaming", notBoolean("streaming")]];

const structuralFail = (version) => [
  ["a card without capabilities", without(realisticCard(version), "capabilities"), [["", mustExist()]]],
  ["capabilities null", withCapabilities(version, null), [["capabilities", notObject()]]],
  ["capabilities as a list", withCapabilities(version, ["streaming", "pushNotifications"]), [["capabilities", notObject()]]],
  ["capabilities as a string", withCapabilities(version, "streaming"), [["capabilities", notObject()]]],
  ["streaming missing", withCapabilities(version, { pushNotifications: true }), [["capabilities", required("streaming")]]],
  ["pushNotifications missing", withCapabilities(version, { streaming: true }), [["capabilities", required("pushNotifications")]]],
  ["pushNotifications as a number", withCapabilities(version, { streaming: true, pushNotifications: 1 }), [["capabilities.pushNotifications", notBoolean("pushNotifications")]]],
  ["streaming null", withCapabilities(version, { streaming: null, pushNotifications: false }), [["capabilities.streaming", notBoolean("streaming")]]],
  ["the proto name push_notifications only", withCapabilities(version, { streaming: true, push_notifications: true }), [["capabilities", required("pushNotifications")]]],
];

const structuralOk = (version) => [
  ["both capabilities disabled", withCapabilities(version, { streaming: false, pushNotifications: false })],
  ["both capabilities enabled", withCapabilities(version, { streaming: true, pushNotifications: true })],
  ["other capabilities next to them", withCapabilities(version, { streaming: true, pushNotifications: false, stateTransitionHistory: true, extensions: [] })],
];

const breakRelease = (doc) => {
  delete doc.capabilities.pushNotifications;
  return [["capabilities", required("pushNotifications")]];
};

const largeCard = (version) => card(version, { name: "Enterprise Operations Agent", capabilities: { streaming: true, pushNotifications: "yes" }, skills: largeSkills(version, 600) });
const largeExpected = () => [["capabilities.pushNotifications", notBoolean("pushNotifications")]];

const versionCases = (version) => {
  if (version === "v1.0") {
    return [
      ["extendedAgentCard does not replace the required capabilities", withCapabilities(version, { extendedAgentCard: true, pushNotifications: true }), [["capabilities", required("streaming")]]],
      ["the realistic card with extendedAgentCard passes", realisticCard(version), []],
    ];
  }
  if (version === "v0.1") return [["stateTransitionHistory does not replace streaming", withCapabilities(version, { stateTransitionHistory: true, pushNotifications: true }), [["capabilities", required("streaming")]]]];
  return [["extensions do not replace pushNotifications", withCapabilities(version, { streaming: true, extensions: [{ uri: "https://example.com/ext/v1" }] }), [["capabilities", required("pushNotifications")]]]];
};

const SPEC = { code: "A2R008", rule: RULE, title: "the Agent Card must declare streaming and pushNotifications as booleans", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, mustExist, notObject, required, notBoolean, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
