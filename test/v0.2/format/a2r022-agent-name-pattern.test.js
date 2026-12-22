const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, noMatch, named, failExpected, describeVersion } = require("../../helpers/rules/a2r022-agent-name-pattern");
const okExample = require("./A2R022/ok-example");
const failExample = require("./A2R022/fail-example");
const failStructural = require("./A2R022/fail-structural-edges");
const okStructural = require("./A2R022/ok-structural-edges");
const failLarge = require("./A2R022/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: failExpected("v0.2"), failStructural, okStructural, failLarge });

describe("A2R022 (A2A v0.2): names written by real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("passes the name \"Currency Agent\"", async () => {
    expect(findings(await linter.run(named("v0.2", "Currency Agent")))).toEqual([]);
  });

  test("reports the name \"Currency Agent 0.2.6 [stable]\"", async () => {
    expect(findings(await linter.run(named("v0.2", "Currency Agent 0.2.6 [stable]")))).toEqual([["name", noMatch("Currency Agent 0.2.6 [stable]")]]);
  });
});
