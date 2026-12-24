const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, notEnabled, FAIL_EXPECTED, describeVersion } = require("../../helpers/rules/a2r017-required-capabilities");
const okExample = require("./A2R017/ok-example");
const failExample = require("./A2R017/fail-example");
const failStructural = require("./A2R017/fail-structural-edges");
const okStructural = require("./A2R017/ok-structural-edges");
const failLarge = require("./A2R017/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: FAIL_EXPECTED, failStructural, okStructural, failLarge });

describe("A2R017 (A2A v1.0): ProtoJSON capabilities", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the original proto field name push_notifications is read as pushNotifications", async () => {
    const doc = realisticCard("v1.0", { capabilities: { streaming: true, push_notifications: false, extended_agent_card: true } });
    expect(findings(await linter.run(doc))).toEqual([["capabilities.push_notifications", notEnabled("pushNotifications")]]);
  });

  test("extendedAgentCard can be required and its proto name satisfies it", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "extendedAgentCard" } });
    expect(findings(await configured.run(realisticCard("v1.0", { capabilities: { extended_agent_card: true } })))).toEqual([]);
    expect(findings(await configured.run(realisticCard("v1.0", { capabilities: { extendedAgentCard: false } })))).toEqual([["capabilities.extendedAgentCard", notEnabled("extendedAgentCard")]]);
  });

  test("A2A 1.1.0-rc: userArtifacts can be required", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "userArtifacts" } });
    expect(findings(await configured.run(realisticCard("v1.0", { release: "1.1.0-rc" })))).toEqual([["capabilities.userArtifacts", notEnabled("userArtifacts")]]);
  });
});
