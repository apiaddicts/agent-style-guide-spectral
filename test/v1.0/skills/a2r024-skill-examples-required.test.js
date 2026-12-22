const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, missing, withSkills, withExamples, failExpected, describeVersion } = require("../../helpers/rules/a2r024-skill-examples-required");
const okExample = require("./A2R024/ok-example");
const failExample = require("./A2R024/fail-example");
const failStructural = require("./A2R024/fail-structural-edges");
const okStructural = require("./A2R024/ok-structural-edges");
const failLarge = require("./A2R024/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: failExpected("v1.0"), failStructural, okStructural, failLarge });

describe("A2R024 (A2A v1.0): examples of real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the examples of the official samples, text and JSON, are usable", async () => {
    const doc = withSkills("v1.0", [withExamples("v1.0", ["Plan a route from '1600 Amphitheatre Parkway' to 'SFO' avoiding tolls.", "{\"origin\": {\"lat\": 37.422, \"lng\": -122.084}}"])]);
    expect(findings(await linter.run(doc))).toEqual([]);
  });

  test("examples are optional in the v1.0 schema but required by this rule", async () => {
    expect(findings(await linter.run(withSkills("v1.0", [withExamples("v1.0", undefined)])))).toEqual([["skills.0", missing("'route-planner'")]]);
  });
});
