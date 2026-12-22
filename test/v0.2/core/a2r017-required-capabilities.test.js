const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, notEnabled, FAIL_EXPECTED, describeVersion } = require("../../helpers/rules/a2r017-required-capabilities");
const okExample = require("./A2R017/ok-example");
const failExample = require("./A2R017/fail-example");
const failStructural = require("./A2R017/fail-structural-edges");
const okStructural = require("./A2R017/ok-structural-edges");
const failLarge = require("./A2R017/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: FAIL_EXPECTED, failStructural, okStructural, failLarge });

describe("A2R017 (A2A v0.2): capabilities across the 0.2.x releases", () => {
  test.each([
    ["0.2.0", [["capabilities", notDeclared("extensions")]]],
    ["0.2.1", [["capabilities", notDeclared("extensions")]]],
    ["0.2.2", []],
    ["0.2.6", []],
  ])("A2A %s: extensions, added in 0.2.2, can be required", async (release, expected) => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "streaming,extensions" } });
    expect(findings(await configured.run(realisticCard("v0.2", { release })))).toEqual(expected);
  });

  test("supportsAuthenticatedExtendedCard is a card field, not a capability", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "supportsAuthenticatedExtendedCard" } });
    expect(findings(await configured.run(realisticCard("v0.2", { release: "0.2.1" })))).toEqual([["capabilities", notDeclared("supportsAuthenticatedExtendedCard")]]);
  });
});
