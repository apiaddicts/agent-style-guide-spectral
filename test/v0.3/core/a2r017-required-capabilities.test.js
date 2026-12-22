const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, notEnabled, FAIL_EXPECTED, describeVersion } = require("../../helpers/rules/a2r017-required-capabilities");
const okExample = require("./A2R017/ok-example");
const failExample = require("./A2R017/fail-example");
const failStructural = require("./A2R017/fail-structural-edges");
const okStructural = require("./A2R017/ok-structural-edges");
const failLarge = require("./A2R017/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: FAIL_EXPECTED, failStructural, okStructural, failLarge });

describe("A2R017 (A2A v0.3): capabilities with extensions", () => {
  test("a required extension list must not be empty", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "streaming,pushNotifications,extensions" } });
    const doc = realisticCard("v0.3");
    expect(findings(await configured.run(doc))).toEqual([]);
    doc.capabilities.extensions = [];
    expect(findings(await configured.run(doc))).toEqual([["capabilities.extensions", notEnabled("extensions")]]);
  });

  test("pushNotifications false is reported even when the skills declare security", async () => {
    const doc = realisticCard("v0.3");
    doc.capabilities.pushNotifications = false;
    expect(findings(await (await linterForRule(RULE)).run(doc))).toEqual([["capabilities.pushNotifications", notEnabled("pushNotifications")]]);
  });
});
