const { linterForRule } = require("../../helpers/utils");
const { realisticCard, authFor } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, v01NotAllowed, notAllowed, withAuth, failExpected, describeVersion } = require("../../helpers/rules/a2r020-authentication-schemes-allowed");
const okExample = require("./A2R020/ok-example");
const failExample = require("./A2R020/fail-example");
const failStructural = require("./A2R020/fail-structural-edges");
const okStructural = require("./A2R020/ok-structural-edges");
const failLarge = require("./A2R020/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: failExpected("v0.1"), failStructural, okStructural, failLarge });

describe("A2R020 (A2A v0.1): free-text schemes of the first Agent Card", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the official v0.1 example OAuth2 is reported by default and passes when allowed", async () => {
    const doc = withAuth("v0.1", { authentication: { schemes: ["OAuth2"], credentials: "see docs" } });
    expect(findings(await linter.run(doc))).toEqual([["authentication.schemes.0", v01NotAllowed("OAuth2")]]);
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "oauth2" } });
    expect(findings(await configured.run(doc))).toEqual([]);
  });
});
