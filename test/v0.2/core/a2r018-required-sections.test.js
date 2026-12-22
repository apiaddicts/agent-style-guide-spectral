const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, isEmpty, withSections, describeVersion } = require("../../helpers/rules/a2r018-required-sections");
const okExample = require("./A2R018/ok-example");
const failExample = require("./A2R018/fail-example");
const failStructural = require("./A2R018/fail-structural-edges");
const okStructural = require("./A2R018/ok-structural-edges");
const failLarge = require("./A2R018/fail-large-generated");

describeVersion("v0.2", {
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

describe("A2R018 (A2A v0.2): sections added along the 0.2.x releases", () => {
  test.each([
    ["0.2.0", [["", notDeclared("iconUrl")], ["", notDeclared("protocolVersion")]]],
    ["0.2.2", [["", notDeclared("protocolVersion")]]],
    ["0.2.4", [["", notDeclared("protocolVersion")]]],
    ["0.2.5", []],
    ["0.2.6", []],
  ])("A2A %s: iconUrl (0.2.2) and protocolVersion (0.2.5) can be required", async (release, expected) => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "iconUrl,protocolVersion" } });
    expect(findings(await configured.run(realisticCard("v0.2", { release })))).toEqual(expected);
  });

  test("additionalInterfaces (0.2.4) can be required", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "additionalInterfaces" } });
    expect(findings(await configured.run(realisticCard("v0.2", { release: "0.2.3" })))).toEqual([["", notDeclared("additionalInterfaces")]]);
    expect(findings(await configured.run(realisticCard("v0.2", { release: "0.2.4" })))).toEqual([]);
  });
});
