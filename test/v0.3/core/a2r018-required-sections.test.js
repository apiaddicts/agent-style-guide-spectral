const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, isEmpty, withSections, describeVersion } = require("../../helpers/rules/a2r018-required-sections");
const okExample = require("./A2R018/ok-example");
const failExample = require("./A2R018/fail-example");
const failStructural = require("./A2R018/fail-structural-edges");
const okStructural = require("./A2R018/ok-structural-edges");
const failLarge = require("./A2R018/fail-large-generated");

describeVersion("v0.3", {
  okExample,
  failExample,
  failExpected: [
    ["", notDeclared("defaultOutputModes")],
    ["securitySchemes", isEmpty("authentication")],
    ["skills", isEmpty("skills")],
  ],
  failStructural,
  okStructural,
  failLarge,
});

describe("A2R018 (A2A v0.3): security of the skills is not the card security section", () => {
  test("security required: a card whose only security is per skill reports it", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "security" } });
    expect(findings(await configured.run(withSections("v0.3", { security: undefined })))).toEqual([["", notDeclared("security")]]);
  });

  test("an empty security list is reported on security", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "security,signatures" } });
    expect(findings(await configured.run(withSections("v0.3", { security: [], signatures: [] })))).toEqual([
      ["security", isEmpty("security")],
      ["signatures", isEmpty("signatures")],
    ]);
  });
});
