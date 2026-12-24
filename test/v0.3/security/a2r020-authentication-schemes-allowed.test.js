const { linterForRule } = require("../../helpers/utils");
const { realisticCard, authFor } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, v01NotAllowed, notAllowed, withAuth, failExpected, describeVersion } = require("../../helpers/rules/a2r020-authentication-schemes-allowed");
const okExample = require("./A2R020/ok-example");
const failExample = require("./A2R020/fail-example");
const failStructural = require("./A2R020/fail-structural-edges");
const okStructural = require("./A2R020/ok-structural-edges");
const failLarge = require("./A2R020/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });

describe("A2R020 (A2A v0.3): mutualTLS", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("a mutualTLS scheme is reported by default and passes when allowed", async () => {
    const doc = realisticCard("v0.3", { auth: authFor("v0.3", ["bearer", "mutualTLS"]) });
    expect(findings(await linter.run(doc))).toEqual([["securitySchemes.mutualTLSAuth.type", notAllowed("mutualTLSAuth", "mutualTLS")]]);
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "Bearer,mutualTLS" } });
    expect(findings(await configured.run(doc))).toEqual([]);
  });
});
