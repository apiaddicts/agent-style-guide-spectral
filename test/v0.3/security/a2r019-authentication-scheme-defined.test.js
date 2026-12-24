const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, FAIL_EXPECTED, findings, noAuth, noType, withAuth, describeVersion } = require("../../helpers/rules/a2r019-authentication-scheme-defined");
const okExample = require("./A2R019/ok-example");
const failExample = require("./A2R019/fail-example");
const failStructural = require("./A2R019/fail-structural-edges");
const okStructural = require("./A2R019/ok-structural-edges");
const failLarge = require("./A2R019/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: FAIL_EXPECTED["v0.3"], failStructural, okStructural, failLarge });

describe("A2R019 (A2A v0.3): per-skill security and mutualTLS", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("security on the skills does not define a card scheme", async () => {
    const doc = realisticCard("v0.3");
    delete doc.securitySchemes;
    delete doc.security;
    expect(findings(await linter.run(doc))).toEqual([["", noAuth()]]);
  });

  test("a mutualTLS scheme, added in 0.3, needs no other field", async () => {
    expect(findings(await linter.run(withAuth("v0.3", { securitySchemes: { mtls: { type: "mutualTLS" } } })))).toEqual([]);
  });
});
