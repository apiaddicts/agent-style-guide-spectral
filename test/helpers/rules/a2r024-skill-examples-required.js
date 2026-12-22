const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, skill, realisticCard, largeSkills, yamlText, findingsFor, byPathAndMessage, timed } = require("../agent-card");

const RULE = "a2a:A2R024";

const findings = findingsFor(RULE);

const missing = (label) => `A2R024: Skill ${label} must provide at least one example.`;
const noUsable = (label) => `A2R024: Skill ${label} must provide at least one non-empty example in examples.`;

const withSkills = (version, skills) => realisticCard(version, { skills });
const withExamples = (version, examples, fields = {}) => {
  const shaped = skill(version, { id: "route-planner", name: "Route Planner", description: "Plans routes.", tags: ["maps"], ...fields });
  if (examples !== undefined) shaped.examples = examples;
  return shaped;
};

const okExample = (version) => realisticCard(version);

const failExample = (version) => {
  const doc = realisticCard(version);
  delete doc.skills[1].examples;
  doc.skills[2].examples = [];
  doc.skills[4].examples = ["", "   ", null];
  doc.skills[5].examples = doc.skills[5].examples[0];
  return doc;
};

const failExpected = (version) => {
  const ids = realisticCard(version).skills.map((entry) => `'${entry.id}'`);
  return [
    ["skills.1", missing(ids[1])],
    ["skills.2.examples", noUsable(ids[2])],
    ["skills.4.examples", noUsable(ids[4])],
    ["skills.5.examples", noUsable(ids[5])],
  ].sort(byPathAndMessage);
};

const structuralFail = (version) => [
  ["examples null", withSkills(version, [withExamples(version, null)]), [["skills.0.examples", noUsable("'route-planner'")]]],
  ["examples as an object", withSkills(version, [withExamples(version, { first: "Plan a route" })]), [["skills.0.examples", noUsable("'route-planner'")]]],
  ["examples as a number", withSkills(version, [withExamples(version, 3)]), [["skills.0.examples", noUsable("'route-planner'")]]],
  ["examples with only non-strings", withSkills(version, [withExamples(version, [42, true, { text: "Plan" }, ["Plan"]])]), [["skills.0.examples", noUsable("'route-planner'")]]],
  ["examples given by $ref", withSkills(version, [withExamples(version, { $ref: "#/x-examples/route" })]), [["skills.0.examples", noUsable("'route-planner'")]]],
  ["a skill labelled by its name when it has no id", withSkills(version, [withExamples(version, undefined, { id: undefined })]), [["skills.0", missing("'Route Planner'")]]],
  ["a skill labelled by its name when its id is blank", withSkills(version, [withExamples(version, [], { id: " " })]), [["skills.0.examples", noUsable("'Route Planner'")]]],
  ["a skill labelled by its index without id nor name", withSkills(version, [withExamples(version, ["Plan"]), { description: "No identity." }]), [["skills.1", missing("at index 1")]]],
  ["an Examples key instead of examples", withSkills(version, [{ ...withExamples(version, undefined), Examples: ["Plan a route"] }]), [["skills.0", missing("'route-planner'")]]],
  ["every skill of the card without examples", withSkills(version, realisticCard(version).skills.map(({ examples, ...rest }) => rest)), realisticCard(version).skills.map((entry, index) => [`skills.${index}`, missing(`'${entry.id}'`)]).sort(byPathAndMessage)],
];

const structuralOk = (version) => [
  ["a card without skills", (() => { const doc = realisticCard(version); delete doc.skills; return doc; })()],
  ["skills null", withSkills(version, null)],
  ["an empty skills list", withSkills(version, [])],
  ["skills that are not objects", withSkills(version, [null, "route-planner", 7])],
  ["one usable example among empty ones", withSkills(version, [withExamples(version, ["", null, "Plan a route from A to B"])])],
  ["a JSON example as a string", withSkills(version, [withExamples(version, ["{\"origin\": \"MAD\", \"destination\": \"JFK\"}"])])],
  ["a multi-line example", withSkills(version, [withExamples(version, ["Plan a route\nfrom Madrid\nto Lisbon"])])],
  ["a one-character example", withSkills(version, [withExamples(version, ["?"])])],
  ["examples at the card level are not required", realisticCard(version, { extra: { examples: [] } })],
];

const largeCard = (version, count = 600) => {
  const skills = largeSkills(version, count, (fields, index) => (index % 5 === 0 ? { ...fields, examples: index % 10 === 0 ? undefined : [] } : fields));
  return card(version, { name: "Enterprise Operations Agent", skills });
};

const largeExpected = (version, count = 600) => {
  const doc = largeCard(version, count);
  const expected = [];
  for (let index = 0; index < count; index += 5) {
    const label = `'${doc.skills[index].id}'`;
    expected.push(index % 10 === 0 ? [`skills.${index}`, missing(label)] : [`skills.${index}.examples`, noUsable(label)]);
  }
  return expected.sort(byPathAndMessage);
};

const describeVersion = (version, fixtures) => {
  describe(`A2R024 (A2A ${version}): every skill must provide at least one example`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the skills of the fail example without a usable example", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes skills with examples and reports one without", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      delete doc.skills[0].examples;
      expect(findings(await linter.run(doc))).toEqual([["skills.0", missing(`'${doc.skills[0].id}'`)]]);
    });

    test("ignores functionOptions", async () => {
      const configured = await linterForRule(RULE, { functionOptions: { "min-examples": 3 } });
      expect(findings(await configured.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("YAML examples that are not strings are not usable", async () => {
      const text = "skills:\n  - id: route-planner\n    examples:\n      - 2024\n      - true\n      - ~\n  - id: map-viewer\n    examples:\n      - |\n        Show the map\n        of Lisbon\n";
      expect(findings(await linter.run(yamlDocument(text)))).toEqual([["skills.0.examples", noUsable("'route-planner'")]]);
    });

    test("reports a very large card in time", async () => {
      const { value, ms } = await timed(() => linter.run(fixtures.failLarge));
      expect(findings(value)).toEqual(largeExpected(version));
      expect(ms).toBeLessThan(20000);
    });
  });
};

module.exports = {
  RULE,
  findings,
  missing,
  noUsable,
  withSkills,
  withExamples,
  okExample,
  failExample,
  failExpected,
  structuralFail,
  structuralOk,
  largeCard,
  largeExpected,
  describeVersion,
};
