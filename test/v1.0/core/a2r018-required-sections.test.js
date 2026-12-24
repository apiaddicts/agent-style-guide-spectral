const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, isEmpty, withSections, describeVersion } = require("../../helpers/rules/a2r018-required-sections");
const okExample = require("./A2R018/ok-example");
const failExample = require("./A2R018/fail-example");
const failStructural = require("./A2R018/fail-structural-edges");
const okStructural = require("./A2R018/ok-structural-edges");
const failLarge = require("./A2R018/fail-large-generated");

describeVersion("v1.0", {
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

describe("A2R018 (A2A v1.0): ProtoJSON sections", () => {
  test("every default section written with its proto field name passes", async () => {
    const doc = realisticCard("v1.0");
    const renamed = { ...doc, default_input_modes: doc.defaultInputModes, default_output_modes: doc.defaultOutputModes, security_schemes: doc.securitySchemes };
    delete renamed.defaultInputModes;
    delete renamed.defaultOutputModes;
    delete renamed.securitySchemes;
    expect(findings(await (await linterForRule(RULE)).run(renamed))).toEqual([]);
  });

  test("an empty supportedInterfaces fails a required url", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "url" } });
    expect(findings(await configured.run(withSections("v1.0", { supportedInterfaces: [] })))).toEqual([["supportedInterfaces", isEmpty("url")]]);
  });

  test("securityRequirements satisfies a required security section", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "securityRequirements,security" } });
    expect(findings(await configured.run(realisticCard("v1.0")))).toEqual([]);
  });
});
