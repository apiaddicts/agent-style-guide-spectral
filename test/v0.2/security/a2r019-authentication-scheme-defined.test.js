const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, FAIL_EXPECTED, findings, noAuth, noType, withAuth, describeVersion } = require("../../helpers/rules/a2r019-authentication-scheme-defined");
const okExample = require("./A2R019/ok-example");
const failExample = require("./A2R019/fail-example");
const failStructural = require("./A2R019/fail-structural-edges");
const okStructural = require("./A2R019/ok-structural-edges");
const failLarge = require("./A2R019/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: FAIL_EXPECTED["v0.2"], failStructural, okStructural, failLarge });

describe("A2R019 (A2A v0.2): OpenAPI-shaped securitySchemes", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test.each(["0.2.0", "0.2.3", "0.2.6"])("A2A %s: security alone, without securitySchemes, defines no scheme", async (release) => {
    const doc = realisticCard("v0.2", { release });
    delete doc.securitySchemes;
    expect(findings(await linter.run(doc))).toEqual([["", noAuth()]]);
  });

  test("the type is read, not the description", async () => {
    const doc = withAuth("v0.2", { securitySchemes: { apiAuth: { description: "type: http, scheme: bearer" } } });
    expect(findings(await linter.run(doc))).toEqual([["securitySchemes.apiAuth", noType("apiAuth")]]);
  });
});
