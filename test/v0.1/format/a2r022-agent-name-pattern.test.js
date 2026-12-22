const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, noMatch, named, failExpected, describeVersion } = require("../../helpers/rules/a2r022-agent-name-pattern");
const okExample = require("./A2R022/ok-example");
const failExample = require("./A2R022/fail-example");
const failStructural = require("./A2R022/fail-structural-edges");
const okStructural = require("./A2R022/ok-structural-edges");
const failLarge = require("./A2R022/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: failExpected("v0.1"), failStructural, okStructural, failLarge });

describe("A2R022 (A2A v0.1): names written by real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("passes the name \"GeoSpatial Route Planner Agent\"", async () => {
    expect(findings(await linter.run(named("v0.1", "GeoSpatial Route Planner Agent")))).toEqual([]);
  });

  test("reports the name \"Travel Concierge (v0.1)\"", async () => {
    expect(findings(await linter.run(named("v0.1", "Travel Concierge (v0.1)")))).toEqual([["name", noMatch("Travel Concierge (v0.1)")]]);
  });
});
