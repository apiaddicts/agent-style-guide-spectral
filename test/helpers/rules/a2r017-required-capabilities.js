const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, realisticCard, largeSkills, yamlText, findingsFor, timed } = require("../agent-card");

const RULE = "a2a:A2R017";
const OPTION = "required-capabilities";
const DEFAULT_LIST = "streaming, pushNotifications";

const findings = findingsFor(RULE);

const missingObject = (list = DEFAULT_LIST) => `A2R017: The Agent Card must declare the capabilities object with ${list} enabled.`;
const notDeclared = (name) => `A2R017: Capability '${name}' must be declared and enabled.`;
const notEnabled = (name) => `A2R017: Capability '${name}' must be enabled (true).`;

const withCapabilities = (version, capabilities, extra = {}) => {
  const doc = realisticCard(version, extra);
  if (capabilities === undefined) delete doc.capabilities;
  else doc.capabilities = capabilities;
  return doc;
};

const okExample = (version) => realisticCard(version);

const failExample = (version) => {
  const doc = realisticCard(version);
  const { pushNotifications, ...rest } = doc.capabilities;
  doc.capabilities = { ...rest, streaming: false };
  return doc;
};

const FAIL_EXPECTED = [
  ["capabilities", notDeclared("pushNotifications")],
  ["capabilities.streaming", notEnabled("streaming")],
];

const structuralFail = (version) => [
  ["a card without capabilities", withCapabilities(version, undefined), [["", missingObject()]]],
  ["capabilities null", withCapabilities(version, null), [["capabilities", missingObject()]]],
  ["capabilities as a list", withCapabilities(version, ["streaming", "pushNotifications"]), [["capabilities", missingObject()]]],
  ["capabilities as a string", withCapabilities(version, "streaming"), [["capabilities", missingObject()]]],
  ["capabilities true", withCapabilities(version, true), [["capabilities", missingObject()]]],
  ["an empty capabilities object", withCapabilities(version, {}), [["capabilities", notDeclared("pushNotifications")], ["capabilities", notDeclared("streaming")]]],
  ["both capabilities false", withCapabilities(version, { streaming: false, pushNotifications: false }), [["capabilities.pushNotifications", notEnabled("pushNotifications")], ["capabilities.streaming", notEnabled("streaming")]]],
  ["streaming as the string true", withCapabilities(version, { streaming: "true", pushNotifications: true }), [["capabilities.streaming", notEnabled("streaming")]]],
  ["streaming as 1", withCapabilities(version, { streaming: 1, pushNotifications: true }), [["capabilities.streaming", notEnabled("streaming")]]],
  ["streaming null", withCapabilities(version, { streaming: null, pushNotifications: true }), [["capabilities.streaming", notEnabled("streaming")]]],
  ["pushNotifications as an empty list", withCapabilities(version, { streaming: true, pushNotifications: [] }), [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
  ["pushNotifications as an object", withCapabilities(version, { streaming: true, pushNotifications: { enabled: true } }), [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
  ["only other capabilities enabled", withCapabilities(version, { stateTransitionHistory: true, extendedAgentCard: true }), [["capabilities", notDeclared("pushNotifications")], ["capabilities", notDeclared("streaming")]]],
  ["capabilities nested one level too deep", withCapabilities(version, { capabilities: { streaming: true, pushNotifications: true } }), [["capabilities", notDeclared("pushNotifications")], ["capabilities", notDeclared("streaming")]]],
];

const structuralOk = (version) => [
  ["a root list", [okExample(version)]],
  ["a root string", "agent-card"],
  ["a root null", null],
  ["a root number", 42],
  ["extra capabilities set to false", withCapabilities(version, { streaming: true, pushNotifications: true, stateTransitionHistory: false, extendedAgentCard: false })],
  ["the ProtoJSON names", withCapabilities(version, { streaming: true, push_notifications: true })],
  ["upper-case keys", withCapabilities(version, { Streaming: true, PushNotifications: true })],
  ["extensions with entries", withCapabilities(version, { streaming: true, pushNotifications: true, extensions: [{ uri: "https://example.com/ext/v1" }] })],
  ["capabilities of the skills ignored", realisticCard(version, { extra: { skillCapabilities: { streaming: false } } })],
];

const PARAMS = (version) => {
  const pushOff = withCapabilities(version, { streaming: true, pushNotifications: false });
  const both = okExample(version);
  const noCapabilities = withCapabilities(version, undefined);
  const extensions = withCapabilities(version, { streaming: true, pushNotifications: true, extensions: [{ uri: "https://example.com/ext/v1", required: false }] });
  const emptyExtensions = withCapabilities(version, { streaming: true, pushNotifications: true, extensions: [] });
  return [
    ["streaming only accepts push off", "streaming", pushOff, []],
    ["pushNotifications only reports push off", "pushNotifications", pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["a spaced list", " streaming ,  pushNotifications ", pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["the ticket spelling", "streaming, push notifications", pushOff, [["capabilities.pushNotifications", notEnabled("push notifications")]]],
    ["the ProtoJSON spelling", "push_notifications", pushOff, [["capabilities.pushNotifications", notEnabled("push_notifications")]]],
    ["kebab spelling", "Push-Notifications", both, []],
    ["duplicates are reported once", "streaming,Streaming,STREAMING", withCapabilities(version, { streaming: false, pushNotifications: true }), [["capabilities.streaming", notEnabled("streaming")]]],
    ["a blank value requires nothing", "", noCapabilities, []],
    ["only separators require nothing", " , ,", noCapabilities, []],
    ["a list requires the object", "streaming", noCapabilities, [["", missingObject("streaming")]]],
    ["three capabilities", "streaming,pushNotifications,stateTransitionHistory", both, version === "v1.0" ? [["capabilities", notDeclared("stateTransitionHistory")]] : [["capabilities.stateTransitionHistory", notEnabled("stateTransitionHistory")]]],
    ["extensions enabled by a non-empty list", "extensions", extensions, []],
    ["extensions disabled by an empty list", "extensions", emptyExtensions, [["capabilities.extensions", notEnabled("extensions")]]],
    ["extendedAgentCard", "extendedAgentCard", both, version === "v1.0" ? [] : [["capabilities", notDeclared("extendedAgentCard")]]],
    ["a list as an array", ["streaming"], pushOff, []],
    ["an array with non-strings", ["pushNotifications", 3, null], pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["a number falls back to the default", 42, pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["a boolean falls back to the default", true, pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["an object falls back to the default", { streaming: true }, pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
    ["null falls back to the default", null, pushOff, [["capabilities.pushNotifications", notEnabled("pushNotifications")]]],
  ];
};

const largeCard = (version, count = 600) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, count) });
  doc.capabilities = { ...doc.capabilities, streaming: false, pushNotifications: "yes" };
  return doc;
};

const LARGE_EXPECTED = [
  ["capabilities.pushNotifications", notEnabled("pushNotifications")],
  ["capabilities.streaming", notEnabled("streaming")],
];

const describeVersion = (version, fixtures) => {
  describe(`A2R017 (A2A ${version}): the Agent Card must enable the required capabilities`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the disabled and the missing capability of the fail example", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes when enabled and reports streaming when disabled", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      doc.capabilities = { ...doc.capabilities, streaming: false };
      expect(findings(await linter.run(doc))).toEqual([["capabilities.streaming", notEnabled("streaming")]]);
    });

    test.each(PARAMS(version))(`${OPTION}: %s`, async (_, value, doc, expected) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: value } });
      expect(findings(await configured.run(doc))).toEqual(expected);
    });

    test("falls back to the default when the rule has no functionOptions", async () => {
      const configured = await linterForRule(RULE, { functionOptions: null });
      expect(findings(await configured.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("a duplicated streaming key is checked on its last value", async () => {
      const render = (a, b) => `{\n  "name": "Dup Agent",\n  "capabilities": { "streaming": ${a}, "streaming": ${b}, "pushNotifications": true }\n}\n`;
      expect(findings(await linter.run(jsonDocument(render("false", "true"))))).toEqual([]);
      expect(findings(await linter.run(jsonDocument(render("true", "false"))))).toEqual([["capabilities.streaming", notEnabled("streaming")]]);
    });

    test("$ref is not resolved: capabilities given by $ref is not an enabled capability set", async () => {
      const doc = realisticCard(version, { capabilities: { $ref: "#/x-shared/capabilities" }, extra: { "x-shared": { capabilities: { streaming: true, pushNotifications: true } } } });
      expect(findings(await linter.run(doc))).toEqual([["capabilities", notDeclared("pushNotifications")], ["capabilities", notDeclared("streaming")]]);
    });

    test("reports a very large card in time", async () => {
      const { value, ms } = await timed(() => linter.run(fixtures.failLarge));
      expect(findings(value)).toEqual(LARGE_EXPECTED);
      expect(ms).toBeLessThan(20000);
    });
  });
};

module.exports = {
  RULE,
  OPTION,
  findings,
  missingObject,
  notDeclared,
  notEnabled,
  withCapabilities,
  okExample,
  failExample,
  FAIL_EXPECTED,
  structuralFail,
  structuralOk,
  largeCard,
  LARGE_EXPECTED,
  describeVersion,
};
