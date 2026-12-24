const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, notEnabled, FAIL_EXPECTED, describeVersion } = require("../../helpers/rules/a2r017-required-capabilities");
const okExample = require("./A2R017/ok-example");
const failExample = require("./A2R017/fail-example");
const failStructural = require("./A2R017/fail-structural-edges");
const okStructural = require("./A2R017/ok-structural-edges");
const failLarge = require("./A2R017/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: FAIL_EXPECTED, failStructural, okStructural, failLarge });

describe("A2R017 (A2A v0.1): capabilities of the first Agent Card", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("stateTransitionHistory does not replace a required capability", async () => {
    const doc = realisticCard("v0.1", { capabilities: { stateTransitionHistory: true } });
    expect(findings(await linter.run(doc))).toEqual([["capabilities", notDeclared("pushNotifications")], ["capabilities", notDeclared("streaming")]]);
  });

  test("v0.1 has no extensions, so requiring them reports the capability as undeclared", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "extensions" } });
    expect(findings(await configured.run(realisticCard("v0.1")))).toEqual([["capabilities", notDeclared("extensions")]]);
  });

  test("authentication does not count as a capability", async () => {
    const doc = realisticCard("v0.1", { capabilities: { streaming: true, pushNotifications: false } });
    expect(findings(await linter.run(doc))).toEqual([["capabilities.pushNotifications", notEnabled("pushNotifications")]]);
  });
});
