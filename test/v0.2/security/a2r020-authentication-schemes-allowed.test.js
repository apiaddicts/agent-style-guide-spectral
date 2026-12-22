const { linterForRule } = require("../../helpers/utils");
const { realisticCard, authFor } = require("../../helpers/agent-card");
const { RULE, OPTION, findings, v01NotAllowed, notAllowed, withAuth, failExpected, describeVersion } = require("../../helpers/rules/a2r020-authentication-schemes-allowed");
const okExample = require("./A2R020/ok-example");
const failExample = require("./A2R020/fail-example");
const failStructural = require("./A2R020/fail-structural-edges");
const okStructural = require("./A2R020/ok-structural-edges");
const failLarge = require("./A2R020/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: failExpected("v0.2"), failStructural, okStructural, failLarge });

describe("A2R020 (A2A v0.2): HTTP schemes and bearerFormat", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("an http bearer scheme written Bearer passes", async () => {
    expect(findings(await linter.run(withAuth("v0.2", { securitySchemes: { a: { type: "http", scheme: "Bearer" } } })))).toEqual([]);
  });

  test("jwt allows a bearer with bearerFormat JWT but not one without it", async () => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: "jwt" } });
    const doc = withAuth("v0.2", { securitySchemes: { jwtAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }, opaqueAuth: { type: "http", scheme: "bearer" } } });
    expect(findings(await configured.run(doc))).toEqual([["securitySchemes.opaqueAuth.scheme", notAllowed("opaqueAuth", "bearer", "jwt")]]);
  });
});
