const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, notDeclared, isEmpty, withSections, describeVersion } = require("../../helpers/rules/a2r018-required-sections");
const okExample = require("./A2R018/ok-example");
const failExample = require("./A2R018/fail-example");
const failStructural = require("./A2R018/fail-structural-edges");
const okStructural = require("./A2R018/ok-structural-edges");
const failLarge = require("./A2R018/fail-large-generated");

describeVersion("v0.1", {
  okExample,
  failExample,
  failExpected: [
    ["", notDeclared("authentication")],
    ["", notDeclared("defaultOutputModes")],
    ["skills", isEmpty("skills")],
  ],
  failStructural,
  okStructural,
  failLarge,
});

describe("A2R018 (A2A v0.1): sections of the first Agent Card", () => {
  test("url and version, required by the v0.1 schema, can be required", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "url,version" } });
    expect(findings(await configured.run(realisticCard("v0.1")))).toEqual([]);
    expect(findings(await configured.run(withSections("v0.1", { url: "" })))).toEqual([["url", isEmpty("url")]]);
  });

  test("authentication without schemes still counts as declared and not empty", async () => {
    const linter = await linterForRule(RULE);
    expect(findings(await linter.run(withSections("v0.1", { authentication: { credentials: "see docs" } })))).toEqual([]);
  });
});
