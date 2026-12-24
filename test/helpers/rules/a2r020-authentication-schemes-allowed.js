const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, realisticCard, largeSkills, authFor, schemeName, yamlText, findingsFor, byPathAndMessage, timed } = require("../agent-card");

const RULE = "a2a:A2R020";
const OPTION = "allowed-schemes";

const findings = findingsFor(RULE);

const v01NotAllowed = (scheme, list = "Bearer") => `A2R020: Authentication scheme '${scheme}' is not allowed. Allowed schemes: ${list}.`;
const notAllowed = (name, used, list = "Bearer") => `A2R020: Security scheme '${name}' uses '${used}', which is not allowed. Allowed schemes: ${list}.`;

const V01_NAMES = { bearer: "Bearer", basic: "Basic", digest: "Digest", jwt: "JWT", apiKey: "ApiKey", oauth2: "OAuth2", openIdConnect: "OpenIdConnect", mutualTLS: "mTLS" };
const HTTP_USED = { bearer: "bearer", basic: "basic", digest: "digest", jwt: "bearer" };
const PROTO_HTTP_USED = { bearer: "Bearer", basic: "Basic", digest: "Digest", jwt: "Bearer" };
const WRAPPERS = { apiKey: "apiKeySecurityScheme", oauth2: "oauth2SecurityScheme", openIdConnect: "openIdConnectSecurityScheme", mutualTLS: "mtlsSecurityScheme" };

const AUTH_KEYS = ["authentication", "securitySchemes", "security", "securityRequirements"];

const withKinds = (version, kinds, fields = {}) => realisticCard(version, { ...fields, auth: authFor(version, kinds) });

const withAuth = (version, auth) => {
  const doc = realisticCard(version);
  AUTH_KEYS.forEach((key) => delete doc[key]);
  return { ...doc, ...auth };
};

const reported = (version, kinds, kind, list = "Bearer") => {
  if (version === "v0.1") return [`authentication.schemes.${kinds.indexOf(kind)}`, v01NotAllowed(V01_NAMES[kind], list)];
  const name = schemeName(kind);
  if (HTTP_USED[kind]) {
    if (version === "v1.0") return [`securitySchemes.${name}.httpAuthSecurityScheme.scheme`, notAllowed(name, PROTO_HTTP_USED[kind], list)];
    return [`securitySchemes.${name}.scheme`, notAllowed(name, HTTP_USED[kind], list)];
  }
  if (version === "v1.0") return [`securitySchemes.${name}.${WRAPPERS[kind]}`, notAllowed(name, kind, list)];
  return [`securitySchemes.${name}.type`, notAllowed(name, kind, list)];
};

const reportedAll = (version, kinds, which, list) => which.map((kind) => reported(version, kinds, kind, list)).sort(byPathAndMessage);

const FAIL_KINDS = ["bearer", "basic", "apiKey", "oauth2"];

const okExample = (version) => withKinds(version, ["bearer"]);

const failExample = (version) => withKinds(version, FAIL_KINDS);

const failExpected = (version) => reportedAll(version, FAIL_KINDS, ["basic", "apiKey", "oauth2"]);

const structuralFail = (version) => [
  ["a v0.1 Basic scheme in any version", withAuth(version, { authentication: { schemes: ["Basic"] } }), [["authentication.schemes.0", v01NotAllowed("Basic")]]],
  ["a v0.1 scheme with surrounding spaces", withAuth(version, { authentication: { schemes: ["  OAuth2  "] } }), [["authentication.schemes.0", v01NotAllowed("OAuth2")]]],
  ["a v0.1 scheme that only contains Bearer", withAuth(version, { authentication: { schemes: ["Bearer-Token"] } }), [["authentication.schemes.0", v01NotAllowed("Bearer-Token")]]],
  ["an http basic scheme", withAuth(version, { securitySchemes: { basicAuth: { type: "http", scheme: "basic" } } }), [["securitySchemes.basicAuth.scheme", notAllowed("basicAuth", "basic")]]],
  ["an http digest scheme", withAuth(version, { securitySchemes: { digestAuth: { type: "http", scheme: "Digest" } } }), [["securitySchemes.digestAuth.scheme", notAllowed("digestAuth", "Digest")]]],
  ["an apiKey scheme", withAuth(version, { securitySchemes: { keyAuth: { type: "apiKey", in: "header", name: "X-Key" } } }), [["securitySchemes.keyAuth.type", notAllowed("keyAuth", "apiKey")]]],
  ["an apiKey scheme with the type in upper case", withAuth(version, { securitySchemes: { keyAuth: { type: "APIKEY" } } }), [["securitySchemes.keyAuth.type", notAllowed("keyAuth", "apiKey")]]],
  ["a mutualTLS scheme", withAuth(version, { securitySchemes: { mtls: { type: "mutualTLS" } } }), [["securitySchemes.mtls.type", notAllowed("mtls", "mutualTLS")]]],
  ["a ProtoJSON basic wrapper", withAuth(version, { securitySchemes: { basicAuth: { httpAuthSecurityScheme: { scheme: "Basic" } } } }), [["securitySchemes.basicAuth.httpAuthSecurityScheme.scheme", notAllowed("basicAuth", "Basic")]]],
  ["a ProtoJSON oauth2 wrapper", withAuth(version, { securitySchemes: { oauth: { oauth2SecurityScheme: { flows: {} } } } }), [["securitySchemes.oauth.oauth2SecurityScheme", notAllowed("oauth", "oauth2")]]],
  ["a ProtoJSON mTLS wrapper with its proto name", withAuth(version, { security_schemes: { mtls: { mtls_security_scheme: {} } } }), [["security_schemes.mtls.mtls_security_scheme", notAllowed("mtls", "mutualTLS")]]],
  ["a ProtoJSON http wrapper with its proto names", withAuth(version, { security_schemes: { basicAuth: { http_auth_security_scheme: { scheme: "basic" } } } }), [["security_schemes.basicAuth.http_auth_security_scheme.scheme", notAllowed("basicAuth", "basic")]]],
  [
    "both v0.1 and later authentication declared",
    withAuth(version, { authentication: { schemes: ["Bearer", "Basic"] }, securitySchemes: { keyAuth: { type: "apiKey" }, bearerAuth: { type: "http", scheme: "bearer" } } }),
    [["authentication.schemes.1", v01NotAllowed("Basic")], ["securitySchemes.keyAuth.type", notAllowed("keyAuth", "apiKey")]],
  ],
];

const structuralOk = (version) => [
  ["a root list", [failExample(version)]],
  ["a root string", "agent-card"],
  ["a root null", null],
  ["no authentication at all, left to A2R019", withAuth(version, {})],
  ["a bearer scheme in another letter case", withAuth(version, { securitySchemes: { a: { type: "http", scheme: "BEARER" }, b: { httpAuthSecurityScheme: { scheme: "bearer" } } } })],
  ["v0.1 Bearer in any letter case", withAuth(version, { authentication: { schemes: ["bearer", "BEARER", " Bearer "] } })],
  ["schemes A2R019 reports", withAuth(version, { securitySchemes: { a: { type: "http" }, b: {}, c: { type: "token" }, d: null, e: { httpAuthSecurityScheme: {}, apiKeySecurityScheme: {} }, f: { httpAuthSecurityScheme: "x" } } })],
  ["v0.1 schemes A2R019 reports", withAuth(version, { authentication: { schemes: ["", 42, null] } })],
  ["securitySchemes that is not a map", withAuth(version, { securitySchemes: [{ type: "apiKey" }] })],
  ["security requirements that name other schemes", withAuth(version, { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } }, security: [{ basicAuth: [] }] })],
];

const PARAM_KINDS = ["bearer", "basic", "jwt", "apiKey", "oauth2", "openIdConnect", "mutualTLS"];

const PARAMS = (version) => {
  const v01 = version === "v0.1";
  const kinds = PARAM_KINDS;
  const all = (which, list) => reportedAll(version, kinds, which, list);
  const others = (allowed) => kinds.filter((kind) => !allowed.includes(kind));
  return [
    ["Bearer and Basic", "Bearer,Basic", others(["bearer", "basic", "jwt"]).concat(v01 ? ["jwt"] : []), "Bearer, Basic"],
    ["lower-case bearer", "bearer", others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "bearer"],
    ["upper-case BEARER with spaces", "  BEARER  ", others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "BEARER"],
    ["jwt matches the bearerFormat from v0.2 and the string in v0.1", "jwt", v01 ? others(["jwt"]) : others(["bearer", "jwt"]), "jwt"],
    ["http allows every http scheme from v0.2", "http", v01 ? kinds : others(["bearer", "basic", "jwt"]), "http"],
    ["oauth2 and openIdConnect", "oauth2,openIdConnect", others(["oauth2", "openIdConnect"]), "oauth2, openIdConnect"],
    ["apiKey matches ApiKey in v0.1", "apiKey", others(["apiKey"]), "apiKey"],
    ["mutualTLS does not match the v0.1 string mTLS", "mutualTLS", others(["mutualTLS"]).concat(v01 ? ["mutualTLS"] : []), "mutualTLS"],
    ["every scheme", "Bearer,Basic,JWT,apiKey,oauth2,openIdConnect,mutualTLS,mTLS", [], "Bearer, Basic, JWT, apiKey, oauth2, openIdConnect, mutualTLS, mTLS"],
    ["a blank value falls back to Bearer", "", others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "Bearer"],
    ["only separators fall back to Bearer", " , ,", others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "Bearer"],
    ["a list as an array", ["Basic"], others(["basic"]), "Basic"],
    ["an array with non-strings", ["Basic", 1, null, ""], others(["basic"]), "Basic"],
    ["duplicates keep the list as written", "Basic,Basic,basic", others(["basic"]), "Basic, basic"],
    ["a number falls back to Bearer", 42, others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "Bearer"],
    ["null falls back to Bearer", null, others(["bearer", "jwt"]).concat(v01 ? ["jwt"] : []), "Bearer"],
  ].map(([label, value, which, list]) => [label, value, withKinds(version, kinds), all([...new Set(which)], list)]);
};

const largeCard = (version, count = 600, schemes = 120) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, count), auth: {} });
  if (version === "v0.1") {
    doc.authentication = { schemes: Array.from({ length: schemes }, (_, i) => (i % 3 === 0 ? "Basic" : "Bearer")) };
    return doc;
  }
  doc.securitySchemes = {};
  for (let i = 0; i < schemes; i++) {
    const basic = version === "v1.0" ? { httpAuthSecurityScheme: { scheme: "Basic" } } : { type: "http", scheme: "basic" };
    const bearer = version === "v1.0" ? { httpAuthSecurityScheme: { scheme: "Bearer", bearerFormat: "JWT" } } : { type: "http", scheme: "bearer", bearerFormat: "JWT" };
    doc.securitySchemes[`tenant${i}Auth`] = i % 3 === 0 ? basic : bearer;
  }
  return doc;
};

const largeExpected = (version, schemes = 120) => {
  const expected = [];
  for (let i = 0; i < schemes; i += 3) {
    if (version === "v0.1") expected.push([`authentication.schemes.${i}`, v01NotAllowed("Basic")]);
    else if (version === "v1.0") expected.push([`securitySchemes.tenant${i}Auth.httpAuthSecurityScheme.scheme`, notAllowed(`tenant${i}Auth`, "Basic")]);
    else expected.push([`securitySchemes.tenant${i}Auth.scheme`, notAllowed(`tenant${i}Auth`, "basic")]);
  }
  return expected.sort(byPathAndMessage);
};

const describeVersion = (version, fixtures) => {
  describe(`A2R020 (A2A ${version}): the authentication schemes must be among the allowed ones`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports every scheme of the fail example that is not Bearer", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes Bearer and reports Basic", async (release) => {
      expect(findings(await linter.run(realisticCard(version, { release })))).toEqual([]);
      const kinds = ["bearer", "basic"];
      expect(findings(await linter.run(realisticCard(version, { release, auth: authFor(version, kinds) })))).toEqual([reported(version, kinds, "basic")]);
    });

    test.each(PARAMS(version))(`${OPTION}: %s`, async (_, value, doc, expected) => {
      const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: value } });
      expect(findings(await configured.run(doc))).toEqual(expected);
    });

    test("falls back to Bearer when the rule has no functionOptions", async () => {
      const configured = await linterForRule(RULE, { functionOptions: null });
      expect(findings(await configured.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("$ref is not resolved: a scheme given by $ref is left to A2R019", async () => {
      const doc = withAuth(version, { securitySchemes: { basicAuth: { $ref: "#/x-schemes/basic" } }, "x-schemes": { basic: { type: "http", scheme: "basic" } } });
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test("reports a very large card in time", async () => {
      const { value, ms } = await timed(() => linter.run(fixtures.failLarge));
      expect(findings(value)).toEqual(largeExpected(version));
      expect(ms).toBeLessThan(20000);
    });
  });
};

module.exports = {
  RULE,
  OPTION,
  findings,
  v01NotAllowed,
  notAllowed,
  reported,
  withKinds,
  withAuth,
  okExample,
  failExample,
  failExpected,
  structuralFail,
  structuralOk,
  largeCard,
  largeExpected,
  describeVersion,
};
