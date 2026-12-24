const { linterForRule } = require("../../helpers/utils");
const { realisticCard } = require("../../helpers/agent-card");
const { RULE, FAIL_EXPECTED, findings, noAuth, noType, withAuth, describeVersion } = require("../../helpers/rules/a2r019-authentication-scheme-defined");
const okExample = require("./A2R019/ok-example");
const failExample = require("./A2R019/fail-example");
const failStructural = require("./A2R019/fail-structural-edges");
const okStructural = require("./A2R019/ok-structural-edges");
const failLarge = require("./A2R019/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: FAIL_EXPECTED["v1.0"], failStructural, okStructural, failLarge });

describe("A2R019 (A2A v1.0): ProtoJSON security scheme wrappers", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the official v1.0 sample with an openIdConnectSecurityScheme defines a scheme", async () => {
    const doc = withAuth("v1.0", {
      securitySchemes: { google: { openIdConnectSecurityScheme: { openIdConnectUrl: "https://accounts.google.com/.well-known/openid-configuration" } } },
      security: [{ google: ["openid", "profile", "email"] }],
    });
    expect(findings(await linter.run(doc))).toEqual([]);
  });

  test("a v1.0 scheme written with the v0.x type field is still read", async () => {
    expect(findings(await linter.run(withAuth("v1.0", { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } })))).toEqual([]);
  });

  test("an unknown wrapper is not a type", async () => {
    const doc = withAuth("v1.0", { securitySchemes: { tokenAuth: { tokenSecurityScheme: { scheme: "Bearer" } } } });
    expect(findings(await linter.run(doc))).toEqual([["securitySchemes.tokenAuth", noType("tokenAuth")]]);
  });
});
