const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, realisticCard, largeSkills, yamlText, findingsFor, timed } = require("../agent-card");

const RULE = "a2a:A2R022";
const OPTION = "pattern";
const DEFAULT_PATTERN = "^[A-Za-z][A-Za-z0-9 _-]*$";

const findings = findingsFor(RULE);

const q = (source) => JSON.stringify(source);
const missingName = (source = DEFAULT_PATTERN) => `A2R022: The Agent Card must have a name that matches the pattern ${q(source)}.`;
const notAString = (source = DEFAULT_PATTERN) => `A2R022: The Agent Card name must be a non-empty string that matches the pattern ${q(source)}.`;
const noMatch = (name, source = DEFAULT_PATTERN) => `A2R022: The Agent Card name '${name}' must match the pattern ${q(source)}.`;

const named = (version, name) => {
  const doc = realisticCard(version);
  if (name === undefined) delete doc.name;
  else doc.name = name;
  return doc;
};

const okExample = (version) => realisticCard(version);

const FAIL_NAMES = {
  "v0.1": "Travel Concierge Agent (beta)",
  "v0.2": "Currency Exchange Agent v2.1",
  "v0.3": "HR Onboarding Agent / People Ops",
  "v1.0": "GeoSpatial Route Planner Agent: Traffic & Maps",
};

const failExample = (version) => named(version, FAIL_NAMES[version]);

const failExpected = (version) => [["name", noMatch(FAIL_NAMES[version])]];

const BAD_NAMES = [
  "Agent (beta)",
  " Leading Space Agent",
  "1st Line Support Agent",
  "Route.Planner",
  "Route/Planner",
  "Route:Planner",
  "Agente de Navegación",
  "Agente Español",
  "Planner \u{1F697}",
  "Planner\nAgent",
  "Planner\tAgent",
  "_Planner",
  "-Planner",
  "Planner's Agent",
  "Planner@Example",
  "Route\u200bPlanner",
];

const GOOD_NAMES = ["A", "agent", "Route Planner Agent", "Route-Planner Agent", "Route_Planner_Agent", "Agent 007", "Planner ", "GeoSpatial Route Planner Agent", "Agent  With  Double  Spaces"];

const structuralFail = (version) => [
  ["a card without name", named(version, undefined), [["", missingName()]]],
  ["a null name", named(version, null), [["name", notAString()]]],
  ["an empty name", named(version, ""), [["name", notAString()]]],
  ["a numeric name", named(version, 42), [["name", notAString()]]],
  ["a boolean name", named(version, true), [["name", notAString()]]],
  ["a name as a list", named(version, ["Route Planner"]), [["name", notAString()]]],
  ["a name as an object", named(version, { en: "Route Planner" }), [["name", notAString()]]],
  ["a name given by $ref", named(version, { $ref: "#/x-names/agent" }), [["name", notAString()]]],
  ...BAD_NAMES.map((name) => [`the name ${q(name)}`, named(version, name), [["name", noMatch(name)]]]),
];

const structuralOk = (version) => [
  ["a root list", [named(version, "Bad (name)")]],
  ["a root string", "Bad (name)"],
  ["a root null", null],
  ["names of the skills and the provider", realisticCard(version, { extra: { provider: { organization: "Example (EU) Ltd.", url: "https://example.com" } } })],
  ...GOOD_NAMES.map((name) => [`the name ${q(name)}`, named(version, name)]),
];

const PARAMS = (version) => [
  ["an anchored UpperCamel words pattern", "^[A-Z][A-Za-z]*( [A-Z][A-Za-z]*)*$", [["Route Planner Agent", []], ["route planner", [["name", noMatch("route planner", "^[A-Z][A-Za-z]*( [A-Z][A-Za-z]*)*$")]]]]],
  ["the /source/flags form", "/^[a-z ]+$/i", [["Route Planner Agent", []], ["Route Planner 2", [["name", noMatch("Route Planner 2", "/^[a-z ]+$/i")]]]]],
  ["an unanchored suffix", "Agent$", [["Route Planner Agent", []], ["Route Planner", [["name", noMatch("Route Planner", "Agent$")]]]]],
  ["an unanchored word", "Agent", [["The Agent of Routes", []], ["Route Planner", [["name", noMatch("Route Planner", "Agent")]]]]],
  ["snake_case names", "^[a-z]+(_[a-z]+)*$", [["route_planner", []], ["Route Planner", [["name", noMatch("Route Planner", "^[a-z]+(_[a-z]+)*$")]]]]],
  ["kebab-case names", "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", [["route-planner-2", []], ["route--planner", [["name", noMatch("route--planner", "^[a-z][a-z0-9]*(-[a-z0-9]+)*$")]]]]],
  ["a length limit", "^.{1,20}$", [["Short Agent", []], ["GeoSpatial Route Planner Agent", [["name", noMatch("GeoSpatial Route Planner Agent", "^.{1,20}$")]]]]],
  ["\\p{L} without the u flag is not a unicode class, as in Spectral's pattern", "^\\p{L}[\\p{L} ]*$", [["Agente de Navegacion", [["name", noMatch("Agente de Navegacion", "^\\p{L}[\\p{L} ]*$")]]]]],
  ["the /u flag for unicode classes", "/^\\p{L}[\\p{L} ]*$/u", [["Agente de Navegación", []], ["Agent 2", [["name", noMatch("Agent 2", "/^\\p{L}[\\p{L} ]*$/u")]]]]],
  ["the /g flag is ignored", "/^Route/g", [["Route Planner", []], ["Route Planner", []], ["Planner", [["name", noMatch("Planner", "/^Route/g")]]]]],
  ["the /y flag is ignored, so the match stays unanchored", "/Agent/y", [["The Agent of Routes", []], ["Route Planner", [["name", noMatch("Route Planner", "/Agent/y")]]]]],
  ["an invalid expression falls back to the default", "([", [["Route Planner", []], ["Route (Planner)", [["name", noMatch("Route (Planner)")]]]]],
  ["an invalid /source/flags falls back to the default", "/^x$/zz", [["Route Planner", []], ["Route (Planner)", [["name", noMatch("Route (Planner)")]]]]],
  ["a blank value falls back to the default", "  ", [["Route (Planner)", [["name", noMatch("Route (Planner)")]]]]],
  ["a number falls back to the default", 42, [["Route (Planner)", [["name", noMatch("Route (Planner)")]]]]],
  ["null falls back to the default", null, [["Route (Planner)", [["name", noMatch("Route (Planner)")]]]]],
  ["the pattern names a missing name", "^Agent", [[undefined, [["", missingName("^Agent")]]]]],
  ["the pattern names a non-string name", "^Agent", [[12, [["name", notAString("^Agent")]]]]],
].flatMap(([label, value, cases]) => cases.map(([name, expected], index) => [`${label} #${index + 1}`, value, named(version, name), expected]));

const largeCard = (version, count = 800) => {
  const doc = card(version, { name: "Enterprise Operations Agent (EMEA) / v3", skills: largeSkills(version, count) });
  return doc;
};

const LARGE_EXPECTED = [["name", noMatch("Enterprise Operations Agent (EMEA) / v3")]];

const describeVersion = (version, fixtures) => {
  describe(`A2R022 (A2A ${version}): the Agent Card name must match the configured pattern`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the name of the fail example", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes its name and reports one with parentheses", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      doc.name = "Agent (preview)";
      expect(findings(await linter.run(doc))).toEqual([["name", noMatch("Agent (preview)")]]);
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

    test("a duplicated name key is checked on its last value", async () => {
      const render = (a, b) => `{\n  "name": ${q(a)},\n  "name": ${q(b)},\n  "version": "1.0.0"\n}\n`;
      expect(findings(await linter.run(jsonDocument(render("Bad (name)", "Good Name"))))).toEqual([]);
      expect(findings(await linter.run(jsonDocument(render("Good Name", "Bad (name)"))))).toEqual([["name", noMatch("Bad (name)")]]);
    });

    test("a very long name is checked in time", async () => {
      const name = `Agent ${"x".repeat(50000)}`;
      const { value, ms } = await timed(() => linter.run(named(version, name)));
      expect(findings(value)).toEqual([]);
      expect(ms).toBeLessThan(20000);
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
  DEFAULT_PATTERN,
  findings,
  missingName,
  notAString,
  noMatch,
  named,
  okExample,
  failExample,
  failExpected,
  structuralFail,
  structuralOk,
  largeCard,
  LARGE_EXPECTED,
  describeVersion,
};
