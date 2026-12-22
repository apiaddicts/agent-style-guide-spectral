const { linterForRule } = require("../../helpers/utils");
const { realisticCard, authFor } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, v01NotAllowed, notAllowed, withAuth, failExpected, describeVersion } = require("../../helpers/rules/a2r020-authentication-schemes-allowed");
const okExample = require("./A2R020/ok-example");
const failExample = require("./A2R020/fail-example");
const failStructural = require("./A2R020/fail-structural-edges");
const okStructural = require("./A2R020/ok-structural-edges");
const failLarge = require("./A2R020/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: failExpected("v1.0"), failStructural, okStructural, failLarge });

describe("A2R020 (A2A v1.0): ProtoJSON wrappers", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the official v1.0 sample, with openIdConnect, is reported by default", async () => {
    const doc = withAuth("v1.0", { securitySchemes: { google: { openIdConnectSecurityScheme: { openIdConnectUrl: "https://accounts.google.com/.well-known/openid-configuration" } } } });
    expect(findings(await linter.run(doc))).toEqual([["securitySchemes.google.openIdConnectSecurityScheme", notAllowed("google", "openIdConnect")]]);
  });

  test("the bearer_format of a ProtoJSON http wrapper is read", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "JWT" } });
    const doc = withAuth("v1.0", { securitySchemes: { a: { http_auth_security_scheme: { scheme: "Bearer", bearer_format: "JWT" } } } });
    expect(findings(await configured.run(doc))).toEqual([]);
  });
});
