const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, skill, realisticCard, yamlText, findingsFor, byPathAndMessage, isObject, timed } = require("../agent-card");
const { K, LABELS, CONVENTIONS, NAMES, acceptedBy, OPTION_READS, OPTION_FALLBACKS, ONE_OF_EACH, ONE_OF_EACH_ACCEPTED, STYLES, STYLE_ACCEPTED_BY } = require("../casing");

const RULE = "a2a:A2R023";
const OPTION = "naming-convention";

const findings = findingsFor(RULE);

const badTag = (tag, convention = K) => `A2R023: Skill tag '${tag}' must be ${LABELS[convention]}.`;
const notAString = (convention = K) => `A2R023: Skill tag must be a non-empty ${LABELS[convention]} string.`;

const expectedFor = (doc, convention = K, label = acceptedBy) => {
  if (!isObject(doc) || !Array.isArray(doc.skills)) return [];
  const expected = [];
  doc.skills.forEach((entry, skillIndex) => {
    if (!isObject(entry) || !Array.isArray(entry.tags)) return;
    entry.tags.forEach((tag, tagIndex) => {
      const at = `skills.${skillIndex}.tags.${tagIndex}`;
      if (typeof tag !== "string" || tag === "") expected.push([at, notAString(convention)]);
      else if (!label(tag).includes(convention)) expected.push([at, badTag(tag, convention)]);
    });
  });
  return expected.sort(byPathAndMessage);
};

const withSkills = (version, skills) => realisticCard(version, { skills });
const tagged = (version, tags, id = "route-planner") => skill(version, { id, name: "Route Planner", description: "Plans routes.", tags, examples: ["Plan a route"] });

const okExample = (version) => realisticCard(version);

const failExample = (version) => {
  const doc = realisticCard(version);
  doc.skills[0].tags = [...doc.skills[0].tags, "Real Time"];
  doc.skills[2].tags = ["customerSupport", doc.skills[2].tags[0]];
  doc.skills[3].tags = [doc.skills[3].tags[0], "", "FINANCE"];
  doc.skills[4].tags = ["self_service", 2024, null];
  return doc;
};

const failExpected = (version) => {
  const tags = realisticCard(version).skills.map((entry) => entry.tags);
  return [
    [`skills.0.tags.${tags[0].length}`, badTag("Real Time")],
    ["skills.2.tags.0", badTag("customerSupport")],
    ["skills.3.tags.1", notAString()],
    ["skills.3.tags.2", badTag("FINANCE")],
    ["skills.4.tags.0", badTag("self_service")],
    ["skills.4.tags.1", notAString()],
    ["skills.4.tags.2", notAString()],
  ].sort(byPathAndMessage);
};

const structuralFail = (version) => [
  ["a tag that is null", withSkills(version, [tagged(version, [null])]), [["skills.0.tags.0", notAString()]]],
  ["an empty tag", withSkills(version, [tagged(version, [""])]), [["skills.0.tags.0", notAString()]]],
  ["a numeric tag", withSkills(version, [tagged(version, [3])]), [["skills.0.tags.0", notAString()]]],
  ["a tag as a list", withSkills(version, [tagged(version, [["maps"]])]), [["skills.0.tags.0", notAString()]]],
  ["a tag as an object", withSkills(version, [tagged(version, [{ name: "maps" }])]), [["skills.0.tags.0", notAString()]]],
  ["a tag given by $ref", withSkills(version, [tagged(version, [{ $ref: "#/x-tags/maps" }])]), [["skills.0.tags.0", notAString()]]],
  ["a hashtag", withSkills(version, [tagged(version, ["#maps"])]), [["skills.0.tags.0", badTag("#maps")]]],
  ["a namespaced tag", withSkills(version, [tagged(version, ["domain:maps"])]), [["skills.0.tags.0", badTag("domain:maps")]]],
  ["the same bad tag in two skills", withSkills(version, [tagged(version, ["Maps"]), tagged(version, ["Maps"], "map-viewer")]), [["skills.0.tags.0", badTag("Maps")], ["skills.1.tags.0", badTag("Maps")]]],
];

const structuralOk = (version) => [
  ["a card without skills", (() => { const doc = realisticCard(version); delete doc.skills; return doc; })()],
  ["skills null", withSkills(version, null)],
  ["skills that are not objects", withSkills(version, [null, "Maps", 7])],
  ["a skill without tags, left to the schema", withSkills(version, [{ id: "route-planner", name: "Route Planner" }])],
  ["tags null", withSkills(version, [tagged(version, null)])],
  ["tags as a string", withSkills(version, [tagged(version, "Real Time")])],
  ["tags as an object", withSkills(version, [tagged(version, { Maps: true })])],
  ["an empty tags list", withSkills(version, [tagged(version, [])])],
  ["tags outside the skills", realisticCard(version, { extra: { tags: ["Bad Tag"], provider: { organization: "Example", url: "https://example.com", tags: ["BadTag"] } } })],
  ["skill ids and names that are not kebab-case", withSkills(version, [skill(version, { id: "RoutePlanner", name: "Route_Planner", description: "Plans.", tags: ["maps"], examples: ["Plan"] })])],
];

const namesCatalog = (version) => withSkills(version, [tagged(version, NAMES.slice(0, 30).map(([name]) => name), "catalog-one"), tagged(version, NAMES.slice(30).map(([name]) => name), "catalog-two")]);

const largeCard = (version, count = 300) => {
  const styles = Object.keys(STYLES);
  const labels = new Map();
  const skills = [];
  for (let i = 0; i < count; i++) {
    const tags = [0, 1, 2].map((offset) => {
      const n = i * 3 + offset;
      const words = [["fleet", "billing", "support"][offset], ["north", "south", "east", "west"][n % 4], `t${n}`];
      const style = styles[n % 7 === 3 ? 0 : n % styles.length];
      const tag = STYLES[style](words);
      labels.set(tag, STYLE_ACCEPTED_BY[style]);
      return tag;
    });
    skills.push(skill(version, { id: `generated-skill-${i}`, name: `Generated skill ${i}`, description: `Generated skill ${i}.`, tags, examples: [`Run ${i}`] }));
  }
  const document = card(version, { name: "Fleet Operations Agent", skills });
  const label = (tag) => {
    if (!labels.has(tag)) throw new Error(`Unexpected generated tag ${tag}`);
    return labels.get(tag);
  };
  return { document, expected: (convention = K) => expectedFor(document, convention, label) };
};

const describeVersion = (version, fixtures) => {
  describe(`A2R023 (A2A ${version}): every skill tag must follow the configured naming convention`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the tags of the fail example that are not kebab-case or not strings", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes kebab-case tags and reports a snake_case one", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      doc.skills[1].tags = ["real_time"];
      expect(findings(await linter.run(doc))).toEqual([["skills.1.tags.0", badTag("real_time")]]);
    });

    test.each(CONVENTIONS)("labels every hand-labelled tag under %s", async (convention) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: LABELS[convention] } });
      const doc = namesCatalog(version);
      const expected = expectedFor(doc, convention);
      expect(findings(await configured.run(doc))).toEqual(expected);
      expect(expected.length).toBe(NAMES.filter(([, accepted]) => !accepted.includes(convention)).length);
    });

    const oneOfEach = () => withSkills(version, [tagged(version, ONE_OF_EACH)]);
    const onlyAcceptedBy = (convention) =>
      ONE_OF_EACH.map((tag, index) => [`skills.0.tags.${index}`, tag])
        .filter(([, tag]) => !ONE_OF_EACH_ACCEPTED[tag].includes(convention))
        .map(([at, tag]) => [at, badTag(tag, convention)])
        .sort(byPathAndMessage);

    test.each(OPTION_READS)(`reads the ${OPTION} value %j as %s`, async (value, convention) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: value } });
      expect(findings(await configured.run(oneOfEach()))).toEqual(onlyAcceptedBy(convention));
    });

    test.each(OPTION_FALLBACKS)(`falls back to kebab-case for the ${OPTION} value %j`, async (value) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: value } });
      expect(findings(await configured.run(oneOfEach()))).toEqual(onlyAcceptedBy(K));
    });

    test("falls back to kebab-case when the rule has no functionOptions", async () => {
      const configured = await linterForRule(RULE, { functionOptions: null });
      expect(findings(await configured.run(oneOfEach()))).toEqual(onlyAcceptedBy(K));
    });

    test("the convention also names the non-string tags", async () => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "camelCase" } });
      expect(findings(await configured.run(withSkills(version, [tagged(version, [1, "maps"])])))).toEqual([["skills.0.tags.0", notAString("camel")]]);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("YAML scalars that are not strings are reported as non-string tags", async () => {
      const text = "skills:\n  - id: route-planner\n    tags:\n      - maps\n      - 2024\n      - true\n      - ~\n      - 'yes'\n";
      expect(findings(await linter.run(yamlDocument(text)))).toEqual([1, 2, 3].map((index) => [`skills.0.tags.${index}`, notAString()]));
    });

    test("reports every non kebab-case tag of a very large card in time", async () => {
      const { document, expected } = fixtures.failLarge;
      const { value, ms } = await timed(() => linter.run(document));
      expect(findings(value)).toEqual(expected());
      expect(expected().length).toBeGreaterThan(300);
      expect(ms).toBeLessThan(20000);
    });
  });
};

module.exports = {
  RULE,
  OPTION,
  findings,
  badTag,
  notAString,
  expectedFor,
  withSkills,
  tagged,
  okExample,
  failExample,
  failExpected,
  structuralFail,
  structuralOk,
  namesCatalog,
  largeCard,
  describeVersion,
};
