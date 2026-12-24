const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, FAIL_EXPECTED, findings, noAuth, noType, withAuth, describeVersion } = require("../../helpers/rules/a2r019-authentication-scheme-defined");
const okExample = require("./A2R019/ok-example");
const failExample = require("./A2R019/fail-example");
const failStructural = require("./A2R019/fail-structural-edges");
const okStructural = require("./A2R019/ok-structural-edges");
const failLarge = require("./A2R019/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: FAIL_EXPECTED["v0.1"], failStructural, okStructural, failLarge });

describe("A2R019 (A2A v0.1): authentication.schemes of the first Agent Card", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the official v0.1 example, with OAuth2 and its credentials, defines a scheme", async () => {
    const doc = withAuth("v0.1", { authentication: { schemes: ["OAuth2"], credentials: "{\"authorizationUrl\": \"https://auth.example.com/authorize\"}" } });
    expect(findings(await linter.run(doc))).toEqual([]);
  });

  test("credentials alone do not define a scheme", async () => {
    const doc = withAuth("v0.1", { authentication: { credentials: "token" } });
    expect(findings(await linter.run(doc))).toEqual([["authentication", "A2R019: authentication must list at least one scheme in schemes."]]);
  });
});
