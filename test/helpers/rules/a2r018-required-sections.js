const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, realisticCard, largeSkills, yamlText, findingsFor, byPathAndMessage, timed } = require("../agent-card");

const RULE = "a2a:A2R018";
const OPTION = "required-sections";
const DEFAULT_SECTIONS = ["capabilities", "defaultInputModes", "defaultOutputModes", "skills"];

const findings = findingsFor(RULE);

const notDeclared = (section) => `A2R018: Section '${section}' must be declared.`;
const isEmpty = (section) => `A2R018: Section '${section}' must not be empty.`;

const authKey = (version) => (version === "v0.1" ? "authentication" : "securitySchemes");

const withSections = (version, changes, fields = {}) => {
  const doc = realisticCard(version, fields);
  Object.entries(changes).forEach(([key, value]) => {
    if (value === undefined) delete doc[key];
    else doc[key] = value;
  });
  return doc;
};

const okExample = (version) => realisticCard(version);

const failExample = (version) => withSections(version, { defaultOutputModes: undefined, skills: [], [authKey(version)]: version === "v0.1" ? undefined : {} });

const structuralFail = (version) => {
  const auth = authKey(version);
  return [
    ["capabilities null", withSections(version, { capabilities: null }), [["capabilities", isEmpty("capabilities")]]],
    ["an empty capabilities object", withSections(version, { capabilities: {} }), [["capabilities", isEmpty("capabilities")]]],
    ["an empty defaultInputModes", withSections(version, { defaultInputModes: [] }), [["defaultInputModes", isEmpty("defaultInputModes")]]],
    ["defaultInputModes as a blank string", withSections(version, { defaultInputModes: "   " }), [["defaultInputModes", isEmpty("defaultInputModes")]]],
    ["defaultOutputModes as an empty string", withSections(version, { defaultOutputModes: "" }), [["defaultOutputModes", isEmpty("defaultOutputModes")]]],
    ["skills missing", withSections(version, { skills: undefined }), [["", notDeclared("skills")]]],
    ["skills null", withSections(version, { skills: null }), [["skills", isEmpty("skills")]]],
    [
      "a card with only a name and a description",
      { name: "Bare Agent", description: "Declares nothing else." },
      DEFAULT_SECTIONS.map((section) => ["", notDeclared(section)]).sort((a, b) => a[1].localeCompare(b[1])),
    ],
    ["sections nested under another key", { name: "Wrapped Agent", card: realisticCard(version) }, DEFAULT_SECTIONS.map((section) => ["", notDeclared(section)]).sort((a, b) => a[1].localeCompare(b[1]))],
  ];
};

const structuralOk = (version) => [
  ["authentication missing, not required by default", withSections(version, { [authKey(version)]: undefined })],
  ["authentication empty, not required by default", withSections(version, { [authKey(version)]: {} })],
  ["authentication null, not required by default", withSections(version, { [authKey(version)]: null })],
  ["a root list", [okExample(version)]],
  ["a root string", "agent-card"],
  ["a root null", null],
  ["a root number", 7],
  ["capabilities false is declared", withSections(version, { capabilities: false })],
  ["a wildcard input mode", withSections(version, { defaultInputModes: ["*/*"] })],
  ["the ProtoJSON names", withSections(version, { defaultInputModes: undefined, defaultOutputModes: undefined, default_input_modes: ["text/plain"], default_output_modes: ["text/plain"] })],
  ["authentication of v0.1 in any version", withSections(version, { securitySchemes: undefined, authentication: { schemes: ["Bearer"] } })],
  ["securitySchemes in any version", withSections(version, { authentication: undefined, securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } })],
  ["security_schemes, the ProtoJSON name", withSections(version, { authentication: undefined, securitySchemes: undefined, security_schemes: { bearerAuth: { httpAuthSecurityScheme: { scheme: "Bearer" } } } })],
  ["one empty and one filled authentication section", withSections(version, { authentication: {}, securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } })],
];

const PARAMS = (version) => {
  const ok = okExample(version);
  const v01 = version === "v0.1";
  return [
    ["a blank value requires nothing", "", {}, []],
    ["authentication when it is configured and missing", "authentication", withSections(version, { [authKey(version)]: undefined }), [["", notDeclared("authentication")]]],
    ["authentication when it is configured and empty", "authentication", withSections(version, { [authKey(version)]: {} }), [[authKey(version), isEmpty("authentication")]]],
    ["authentication with the default sections", "capabilities,authentication,defaultInputModes,defaultOutputModes,skills", failExample(version), [["", notDeclared("defaultOutputModes")], v01 ? ["", notDeclared("authentication")] : [authKey(version), isEmpty("authentication")], ["skills", isEmpty("skills")]].sort(byPathAndMessage)],
    ["only separators require nothing", " ,, ", { name: "Bare Agent" }, []],
    ["name, description and version", "name,description,version", withSections(version, { version: undefined }), [["", notDeclared("version")]]],
    ["url is satisfied by supportedInterfaces in v1.0", "url", ok, []],
    ["supportedInterfaces is satisfied by url in v0.x", "supportedInterfaces", ok, []],
    ["security is satisfied by securityRequirements in v1.0", "security", ok, v01 ? [["", notDeclared("security")]] : []],
    ["securityRequirements is satisfied by security in v0.2 and v0.3", "securityRequirements", ok, v01 ? [["", notDeclared("securityRequirements")]] : []],
    ["securitySchemes is satisfied by authentication in v0.1", "securitySchemes", ok, []],
    ["provider, documentationUrl and iconUrl", "provider,documentationUrl,iconUrl", ok, v01 ? [["", notDeclared("iconUrl")]] : []],
    ["signatures", "signatures", ok, version === "v0.3" || version === "v1.0" ? [] : [["", notDeclared("signatures")]]],
    ["protocolVersion", "protocolVersion", ok, version === "v0.2" || version === "v0.3" ? [] : [["", notDeclared("protocolVersion")]]],
    ["a spaced name", "Default Input Modes", ok, []],
    ["the ProtoJSON spelling", "default_output_modes", withSections(version, { defaultOutputModes: [] }), [["defaultOutputModes", isEmpty("default_output_modes")]]],
    ["duplicates are reported once", "skills,Skills,SKILLS", withSections(version, { skills: undefined }), [["", notDeclared("skills")]]],
    ["an unknown section", "x-owner", ok, [["", notDeclared("x-owner")]]],
    ["a list as an array", ["skills"], withSections(version, { skills: [] }), [["skills", isEmpty("skills")]]],
    ["an array with non-strings", ["capabilities", 1, null], withSections(version, { capabilities: {} }), [["capabilities", isEmpty("capabilities")]]],
    ["a number falls back to the default", 42, withSections(version, { skills: undefined }), [["", notDeclared("skills")]]],
    ["an object falls back to the default", { skills: true }, withSections(version, { skills: undefined }), [["", notDeclared("skills")]]],
    ["null falls back to the default", null, withSections(version, { skills: undefined }), [["", notDeclared("skills")]]],
  ];
};

const largeCard = (version, count = 600) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, count) });
  doc.capabilities = {};
  doc.defaultOutputModes = [];
  return doc;
};

const LARGE_EXPECTED = [
  ["capabilities", isEmpty("capabilities")],
  ["defaultOutputModes", isEmpty("defaultOutputModes")],
];

const describeVersion = (version, fixtures) => {
  describe(`A2R018 (A2A ${version}): the Agent Card must declare the required sections`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the missing and empty sections of the fail example", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes complete and reports defaultInputModes when missing", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      delete doc.defaultInputModes;
      expect(findings(await linter.run(doc))).toEqual([["", notDeclared("defaultInputModes")]]);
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

    test("$ref is not resolved: a section given by $ref counts as declared and not empty", async () => {
      const doc = withSections(version, { skills: { $ref: "#/x-skills" }, "x-skills": [] });
      expect(findings(await linter.run(doc))).toEqual([]);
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
  DEFAULT_SECTIONS,
  findings,
  notDeclared,
  isEmpty,
  withSections,
  okExample,
  failExample,
  structuralFail,
  structuralOk,
  largeCard,
  LARGE_EXPECTED,
  describeVersion,
};
