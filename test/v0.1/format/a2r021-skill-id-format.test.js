const { linterForRule } = require("../../helpers/utils");
const { RULE, OPTION, findings, badId, plain, withSkills, failExpected, describeVersion } = require("../../helpers/rules/a2r021-skill-id-format");
const okExample = require("./A2R021/ok-example");
const failExample = require("./A2R021/fail-example");
const failStructural = require("./A2R021/fail-structural-edges");
const okStructural = require("./A2R021/ok-structural-edges");
const failLarge = require("./A2R021/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: failExpected("v0.1"), failStructural, okStructural, failLarge });

describe("A2R021 (A2A v0.1): skill ids of the first Agent Card", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the id of the official v0.1 example is kebab-case", async () => {
    expect(findings(await linter.run(withSkills("v0.1", [plain("v0.1", "route-optimizer-traffic")])))).toEqual([]);
  });

  test("a v0.1 skill whose id repeats its human name is reported", async () => {
    expect(findings(await linter.run(withSkills("v0.1", [plain("v0.1", "Flight Search")])))).toEqual([["skills.0.id", badId("Flight Search")]]);
  });
});
