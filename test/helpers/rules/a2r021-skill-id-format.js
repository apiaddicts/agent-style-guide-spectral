const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, skill, realisticCard, yamlText, findingsFor, byPathAndMessage, isObject, timed } = require("../agent-card");
const { K, LABELS, CONVENTIONS, NAMES, acceptedBy, OPTION_READS, OPTION_FALLBACKS, ONE_OF_EACH, ONE_OF_EACH_ACCEPTED, STYLES, STYLE_ACCEPTED_BY } = require("../casing");

const RULE = "a2a:A2R021";
const OPTION = "naming-convention";

const findings = findingsFor(RULE);

const badId = (id, convention = K) => `A2R021: Skill id '${id}' must be ${LABELS[convention]}.`;
const missingId = (convention = K) => `A2R021: Skill must have a ${LABELS[convention]} id.`;
const notAString = (convention = K) => `A2R021: Skill id must be a non-empty ${LABELS[convention]} string.`;

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const expectedFor = (doc, convention = K, label = acceptedBy) => {
  if (!isObject(doc) || !Array.isArray(doc.skills)) return [];
  const expected = [];
  doc.skills.forEach((entry, index) => {
    if (!isObject(entry)) return;
    const at = `skills.${index}`;
    if (!has(entry, "id") || entry.id === undefined) expected.push([at, missingId(convention)]);
    else if (typeof entry.id !== "string" || entry.id === "") expected.push([`${at}.id`, notAString(convention)]);
    else if (!label(entry.id).includes(convention)) expected.push([`${at}.id`, badId(entry.id, convention)]);
  });
  return expected.sort(byPathAndMessage);
};

const toCamel = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const toSnake = (id) => id.replace(/-/g, "_");

const okExample = (version) => realisticCard(version);

const failExample = (version) => {
  const doc = realisticCard(version);
  doc.skills[1].id = toCamel(doc.skills[1].id);
  doc.skills[3].id = toSnake(doc.skills[3].id);
  delete doc.skills[4].id;
  doc.skills[5].id = 42;
  return doc;
};

const failExpected = (version) => {
  const ids = realisticCard(version).skills.map((entry) => entry.id);
  return [
    ["skills.1.id", badId(toCamel(ids[1]))],
    ["skills.3.id", badId(toSnake(ids[3]))],
    ["skills.4", missingId()],
    ["skills.5.id", notAString()],
  ].sort(byPathAndMessage);
};

const withSkills = (version, skills) => realisticCard(version, { skills });
const plain = (version, id) => skill(version, { id, name: "Route Planner", description: "Plans routes.", tags: ["maps"], examples: ["Plan a route"] });

const structuralFail = (version) => {
  const named = plain(version, "route-planner");
  const nameless = { ...named };
  delete nameless.id;
  return [
    ["a skill without id", withSkills(version, [named, nameless]), [["skills.1", missingId()]]],
    ["an id that is null", withSkills(version, [{ ...named, id: null }]), [["skills.0.id", notAString()]]],
    ["an empty id", withSkills(version, [{ ...named, id: "" }]), [["skills.0.id", notAString()]]],
    ["a numeric id", withSkills(version, [{ ...named, id: 7 }]), [["skills.0.id", notAString()]]],
    ["a boolean id", withSkills(version, [{ ...named, id: false }]), [["skills.0.id", notAString()]]],
    ["an id as a list", withSkills(version, [{ ...named, id: ["route-planner"] }]), [["skills.0.id", notAString()]]],
    ["an id as an object", withSkills(version, [{ ...named, id: { value: "route-planner" } }]), [["skills.0.id", notAString()]]],
    ["an id given by $ref", withSkills(version, [{ ...named, id: { $ref: "#/x-ids/route" } }]), [["skills.0.id", notAString()]]],
    ["the skill name used as id", withSkills(version, [{ ...named, id: "Route Planner" }]), [["skills.0.id", badId("Route Planner")]]],
    ["an Id key instead of id", withSkills(version, [{ ...nameless, Id: "route-planner" }]), [["skills.0", missingId()]]],
  ];
};

const structuralOk = (version) => [
  ["a card without skills", (() => { const doc = realisticCard(version); delete doc.skills; return doc; })()],
  ["skills null", withSkills(version, null)],
  ["skills as an object keyed by id", realisticCard(version, { extra: { skills: { RouteOptimizer: plain(version, "RouteOptimizer") } } })],
  ["skills that are not objects", withSkills(version, [null, "RouteOptimizer", 7, true, ["Route_Optimizer"]])],
  ["a root list of skills", [plain(version, "RouteOptimizer")]],
  ["a root null", null],
  ["ids elsewhere in the card", realisticCard(version, { extra: { provider: { organization: "Example", url: "https://example.com", id: "Bad_Id" }, metadata: { id: "BadId" } } })],
  ["skill names, tags and examples that are not kebab-case", withSkills(version, [skill(version, { id: "route-planner", name: "Route_Planner", description: "Plans.", tags: ["Bad_Tag"], examples: ["id: BadId"] })])],
];

const namesCatalog = (version) => withSkills(version, NAMES.map(([id], index) => ({ ...plain(version, id), name: `Skill ${index}` })));

const largeCard = (version, count = 600) => {
  const styles = Object.keys(STYLES);
  const labels = new Map();
  const skills = [];
  for (let i = 0; i < count; i++) {
    const words = ["fleet", ["dispatch", "track", "report", "plan"][i % 4], ["north", "south", "east", "west", "central"][i % 5], `v${Math.floor(i / 60) + 1}`, `n${i}`];
    const style = styles[i % 7 === 3 ? 0 : i % styles.length];
    const id = STYLES[style](words);
    labels.set(id, STYLE_ACCEPTED_BY[style]);
    skills.push(skill(version, { id, name: `Fleet skill ${i}`, description: `Generated skill ${i}.`, tags: ["fleet"], examples: [`Run skill ${i}`] }));
  }
  const document = card(version, { name: "Fleet Operations Agent", skills });
  const label = (id) => {
    if (!labels.has(id)) throw new Error(`Unexpected generated id ${id}`);
    return labels.get(id);
  };
  return { document, expected: (convention = K) => expectedFor(document, convention, label) };
};

const describeVersion = (version, fixtures) => {
  describe(`A2R021 (A2A ${version}): every skill id must follow the configured naming convention`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the ids of the fail example that are not kebab-case or not strings", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes kebab-case ids and reports a camelCase one", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      doc.skills[0].id = "routeOptimizer";
      expect(findings(await linter.run(doc))).toEqual([["skills.0.id", badId("routeOptimizer")]]);
    });

    test.each(CONVENTIONS)("labels every hand-labelled id under %s", async (convention) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: LABELS[convention] } });
      const doc = namesCatalog(version);
      const expected = expectedFor(doc, convention);
      expect(findings(await configured.run(doc))).toEqual(expected);
      expect(expected.length).toBe(NAMES.filter(([, accepted]) => !accepted.includes(convention)).length);
    });

    const oneOfEach = () => withSkills(version, ONE_OF_EACH.map((id) => plain(version, id)));
    const onlyAcceptedBy = (convention) =>
      ONE_OF_EACH.map((id, index) => [`skills.${index}.id`, id])
        .filter(([, id]) => !ONE_OF_EACH_ACCEPTED[id].includes(convention))
        .map(([at, id]) => [at, badId(id, convention)])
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

    test("the convention also applies to missing and non-string ids", async () => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "snake_case" } });
      const doc = withSkills(version, [{ name: "No id" }, { id: 3 }]);
      expect(findings(await configured.run(doc))).toEqual([["skills.0", missingId("snake")], ["skills.1.id", notAString("snake")]]);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("a duplicated id key is checked on its last value", async () => {
      const render = (a, b) => `{\n  "skills": [\n    { "id": ${JSON.stringify(a)}, "id": ${JSON.stringify(b)}, "name": "Route" }\n  ]\n}\n`;
      expect(findings(await linter.run(jsonDocument(render("routePlanner", "route-planner"))))).toEqual([]);
      expect(findings(await linter.run(jsonDocument(render("route-planner", "routePlanner"))))).toEqual([["skills.0.id", badId("routePlanner")]]);
    });

    test("reports every non kebab-case id of a very large card in time", async () => {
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
  badId,
  missingId,
  notAString,
  expectedFor,
  okExample,
  failExample,
  failExpected,
  withSkills,
  plain,
  structuralFail,
  structuralOk,
  namesCatalog,
  largeCard,
  describeVersion,
};
