const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, noMatch, named, failExpected, describeVersion } = require("../../helpers/rules/a2r022-agent-name-pattern");
const okExample = require("./A2R022/ok-example");
const failExample = require("./A2R022/fail-example");
const failStructural = require("./A2R022/fail-structural-edges");
const okStructural = require("./A2R022/ok-structural-edges");
const failLarge = require("./A2R022/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: failExpected("v1.0"), failStructural, okStructural, failLarge });

describe("A2R022 (A2A v1.0): names written by real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("passes the name \"Research Assistant Agent\"", async () => {
    expect(findings(await linter.run(named("v1.0", "Research Assistant Agent")))).toEqual([]);
  });

  test("reports the name \"Research Assistant Agent – Beta\"", async () => {
    expect(findings(await linter.run(named("v1.0", "Research Assistant Agent – Beta")))).toEqual([["name", noMatch("Research Assistant Agent – Beta")]]);
  });
});
