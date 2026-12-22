const { linterForRule, jsonDocument, yamlDocument } = require("./utils");
const { RELEASES, realisticCard, yamlText, timed } = require("./agent-card");

const describeRule = (spec, version, fixtures) => {
  describe(`${spec.code} (A2A ${version}): ${spec.title}`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(spec.rule);
    });

    test("passes the ok example", async () => {
      expect(spec.findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the fail example", async () => {
      expect(spec.findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(spec.findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(spec.findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes the realistic card and reports it once broken", async (release) => {
      const doc = realisticCard(version, { release });
      expect(spec.findings(await linter.run(doc))).toEqual([]);
      const expected = spec.breakRelease(doc, release);
      expect(spec.findings(await linter.run(doc))).toEqual(expected);
    });

    if (spec.params) {
      test.each(spec.params(version))("with %s", async (_, functionOptions, doc, expected) => {
        const configured = await linterForRule(spec.rule, { functionOptions });
        expect(spec.findings(await configured.run(doc))).toEqual(expected);
      });
    }

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(spec.findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(spec.findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("reports a very large card in time", async () => {
      const { value, ms } = await timed(() => linter.run(fixtures.failLarge));
      expect(spec.findings(value)).toEqual(spec.largeExpected(version));
      expect(ms).toBeLessThan(20000);
    });

    if (spec.versionCases) {
      test.each(spec.versionCases(version))(`A2A ${version}: %s`, async (_, doc, expected) => {
        expect(spec.findings(await linter.run(doc))).toEqual(expected);
      });
    }
  });
};

module.exports = { describeRule };
