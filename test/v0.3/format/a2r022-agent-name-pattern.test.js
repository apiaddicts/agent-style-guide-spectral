const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, noMatch, named, failExpected, describeVersion } = require("../../helpers/rules/a2r022-agent-name-pattern");
const okExample = require("./A2R022/ok-example");
const failExample = require("./A2R022/fail-example");
const failStructural = require("./A2R022/fail-structural-edges");
const okStructural = require("./A2R022/ok-structural-edges");
const failLarge = require("./A2R022/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });

describe("A2R022 (A2A v0.3): names written by real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("passes the name \"HR Onboarding Agent\"", async () => {
    expect(findings(await linter.run(named("v0.3", "HR Onboarding Agent")))).toEqual([]);
  });

  test("reports the name \"HR Onboarding Agent | EMEA\"", async () => {
    expect(findings(await linter.run(named("v0.3", "HR Onboarding Agent | EMEA")))).toEqual([["name", noMatch("HR Onboarding Agent | EMEA")]]);
  });
});
