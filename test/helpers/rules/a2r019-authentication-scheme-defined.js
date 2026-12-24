const { linterForRule, jsonDocument, yamlDocument } = require("../utils");
const { RELEASES, card, realisticCard, largeSkills, authFor, yamlText, findingsFor, byPathAndMessage, timed } = require("../agent-card");

const RULE = "a2a:A2R019";

const findings = findingsFor(RULE);

const noAuth = () => "A2R019: The Agent Card must declare at least one authentication scheme: authentication in v0.1, securitySchemes from v0.2.";
const authNotObject = () => "A2R019: authentication must be an object that lists at least one scheme in schemes.";
const noSchemes = () => "A2R019: authentication must list at least one scheme in schemes.";
const schemeNotText = () => "A2R019: Authentication scheme must be a non-empty string.";
const schemesNotMap = () => "A2R019: securitySchemes must map each name to a security scheme.";
const schemesEmpty = () => "A2R019: securitySchemes must define at least one security scheme.";
const notObject = (name) => `A2R019: Security scheme '${name}' must be an object.`;
const severalTypes = (name) => `A2R019: Security scheme '${name}' must declare exactly one scheme type.`;
const wrapperNotObject = (name, wrapper) => `A2R019: Security scheme '${name}' must declare ${wrapper} as an object.`;
const noType = (name) => `A2R019: Security scheme '${name}' must declare its type.`;
const unknownType = (name, type) => `A2R019: Security scheme '${name}' has an unknown type ${JSON.stringify(type)}.`;
const httpNoScheme = (name) => `A2R019: Security scheme '${name}' of type http must define its scheme, e.g. Bearer.`;

const AUTH_KEYS = ["authentication", "securitySchemes", "security", "securityRequirements"];

const withAuth = (version, auth, fields = {}) => {
  const doc = realisticCard(version, fields);
  AUTH_KEYS.forEach((key) => delete doc[key]);
  return { ...doc, ...auth };
};

const okExample = (version) => realisticCard(version, { auth: authFor(version, ["bearer", "apiKey", "oauth2"]) });

const failExample = (version) => {
  if (version === "v0.1") return withAuth(version, { authentication: { schemes: ["Bearer", " ", null], credentials: "Request a token at https://travel-agent.example.com/tokens" } });
  if (version === "v1.0") {
    return withAuth(version, {
      securitySchemes: {
        bearerAuth: { httpAuthSecurityScheme: { bearerFormat: "JWT", description: "Token issued by the identity provider." } },
        apiKeyAuth: { apiKeySecurityScheme: { location: "header", name: "X-API-Key" } },
        mixedAuth: { httpAuthSecurityScheme: { scheme: "Bearer" }, apiKeySecurityScheme: { location: "query", name: "key" } },
        partnerAuth: { description: "Ask the partner team for access." },
      },
      securityRequirements: [{ schemes: { bearerAuth: { list: [] } } }],
    });
  }
  return withAuth(version, {
    securitySchemes: {
      bearerAuth: { type: "http", bearerFormat: "JWT", description: "Token issued by the identity provider." },
      apiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key" },
      legacyAuth: { type: "token", description: "Legacy session token." },
      partnerAuth: { in: "header", name: "X-Partner-Key" },
    },
    security: [{ bearerAuth: [] }],
  });
};

const FAIL_EXPECTED = {
  "v0.1": [
    ["authentication.schemes.1", schemeNotText()],
    ["authentication.schemes.2", schemeNotText()],
  ],
  "v0.2": [
    ["securitySchemes.bearerAuth", httpNoScheme("bearerAuth")],
    ["securitySchemes.legacyAuth.type", unknownType("legacyAuth", "token")],
    ["securitySchemes.partnerAuth", noType("partnerAuth")],
  ],
  "v1.0": [
    ["securitySchemes.bearerAuth.httpAuthSecurityScheme", httpNoScheme("bearerAuth")],
    ["securitySchemes.mixedAuth", severalTypes("mixedAuth")],
    ["securitySchemes.partnerAuth", noType("partnerAuth")],
  ],
};
FAIL_EXPECTED["v0.3"] = FAIL_EXPECTED["v0.2"];

const structuralFail = (version) => [
  ["a card without authentication", withAuth(version, {}), [["", noAuth()]]],
  ["authentication null", withAuth(version, { authentication: null }), [["authentication", authNotObject()]]],
  ["authentication as a string", withAuth(version, { authentication: "Bearer" }), [["authentication", authNotObject()]]],
  ["authentication as a list", withAuth(version, { authentication: ["Bearer"] }), [["authentication", authNotObject()]]],
  ["authentication without schemes", withAuth(version, { authentication: { credentials: "token" } }), [["authentication", noSchemes()]]],
  ["an empty schemes list", withAuth(version, { authentication: { schemes: [] } }), [["authentication.schemes", noSchemes()]]],
  ["schemes as a string", withAuth(version, { authentication: { schemes: "Bearer" } }), [["authentication.schemes", noSchemes()]]],
  ["schemes null", withAuth(version, { authentication: { schemes: null } }), [["authentication.schemes", noSchemes()]]],
  ["schemes with an empty string, a number and an object", withAuth(version, { authentication: { schemes: ["", 42, { name: "Bearer" }, "Bearer"] } }), [0, 1, 2].map((index) => [`authentication.schemes.${index}`, schemeNotText()])],
  ["securitySchemes null", withAuth(version, { securitySchemes: null }), [["securitySchemes", schemesNotMap()]]],
  ["securitySchemes as a list", withAuth(version, { securitySchemes: [{ type: "http", scheme: "bearer" }] }), [["securitySchemes", schemesNotMap()]]],
  ["securitySchemes as a string", withAuth(version, { securitySchemes: "bearer" }), [["securitySchemes", schemesNotMap()]]],
  ["an empty securitySchemes", withAuth(version, { securitySchemes: {} }), [["securitySchemes", schemesEmpty()]]],
  ["a scheme that is null", withAuth(version, { securitySchemes: { tokenAuth: null } }), [["securitySchemes.tokenAuth", notObject("tokenAuth")]]],
  ["a scheme that is a string", withAuth(version, { securitySchemes: { tokenAuth: "bearer" } }), [["securitySchemes.tokenAuth", notObject("tokenAuth")]]],
  ["a scheme without type", withAuth(version, { securitySchemes: { tokenAuth: {} } }), [["securitySchemes.tokenAuth", noType("tokenAuth")]]],
  ["a numeric type", withAuth(version, { securitySchemes: { tokenAuth: { type: 42 } } }), [["securitySchemes.tokenAuth.type", unknownType("tokenAuth", 42)]]],
  ["the scheme written as the type", withAuth(version, { securitySchemes: { tokenAuth: { type: "Bearer" } } }), [["securitySchemes.tokenAuth.type", unknownType("tokenAuth", "Bearer")]]],
  ["an http scheme without scheme", withAuth(version, { securitySchemes: { tokenAuth: { type: "http", bearerFormat: "JWT" } } }), [["securitySchemes.tokenAuth", httpNoScheme("tokenAuth")]]],
  ["an http scheme with a blank scheme", withAuth(version, { securitySchemes: { tokenAuth: { type: "http", scheme: "  " } } }), [["securitySchemes.tokenAuth.scheme", httpNoScheme("tokenAuth")]]],
  ["an http scheme with a null scheme", withAuth(version, { securitySchemes: { tokenAuth: { type: "http", scheme: null } } }), [["securitySchemes.tokenAuth.scheme", httpNoScheme("tokenAuth")]]],
  ["a wrapper that is null", withAuth(version, { securitySchemes: { tokenAuth: { httpAuthSecurityScheme: null } } }), [["securitySchemes.tokenAuth.httpAuthSecurityScheme", wrapperNotObject("tokenAuth", "httpAuthSecurityScheme")]]],
  ["an http wrapper without scheme", withAuth(version, { securitySchemes: { tokenAuth: { httpAuthSecurityScheme: {} } } }), [["securitySchemes.tokenAuth.httpAuthSecurityScheme", httpNoScheme("tokenAuth")]]],
  ["a ProtoJSON http wrapper with an empty scheme", withAuth(version, { securitySchemes: { tokenAuth: { http_auth_security_scheme: { scheme: "" } } } }), [["securitySchemes.tokenAuth.http_auth_security_scheme.scheme", httpNoScheme("tokenAuth")]]],
  [
    "two wrappers in one scheme",
    withAuth(version, { securitySchemes: { tokenAuth: { httpAuthSecurityScheme: { scheme: "Bearer" }, oauth2SecurityScheme: { flows: {} } } } }),
    [["securitySchemes.tokenAuth", severalTypes("tokenAuth")]],
  ],
  ["empty authentication and securitySchemes", withAuth(version, { authentication: {}, securitySchemes: {} }), [["authentication", noSchemes()], ["securitySchemes", schemesEmpty()]]],
  ["security requirements without schemes", withAuth(version, { security: [{ bearerAuth: [] }], securityRequirements: [{ schemes: { bearerAuth: { list: [] } } }] }), [["", noAuth()]]],
];

const structuralOk = (version) => [
  ["a root list", [okExample(version)]],
  ["a root string", "agent-card"],
  ["a root null", null],
  ["every OpenAPI-shaped type", withAuth(version, authFor("v0.2", ["bearer", "basic", "digest", "apiKey", "oauth2", "openIdConnect", "mutualTLS"]))],
  ["every ProtoJSON wrapper", withAuth(version, authFor("v1.0", ["bearer", "basic", "digest", "apiKey", "oauth2", "openIdConnect", "mutualTLS"]))],
  ["authentication with several schemes", withAuth(version, { authentication: { schemes: ["Bearer", "OAuth2", "ApiKey"], credentials: null } })],
  ["types in another letter case", withAuth(version, { securitySchemes: { a: { type: "HTTP", scheme: "bearer" }, b: { type: "OAuth2", flows: {} }, c: { type: "apikey" } } })],
  ["the ProtoJSON names", withAuth(version, { security_schemes: { a: { http_auth_security_scheme: { scheme: "Bearer" } }, b: { mtls_security_scheme: {} } } })],
  ["an apiKey scheme without name, not checked by this rule", withAuth(version, { securitySchemes: { a: { type: "apiKey" } } })],
  ["a non-http wrapper with no fields", withAuth(version, { securitySchemes: { a: { openIdConnectSecurityScheme: {} } } })],
];

const largeCard = (version, count = 600, schemes = 120) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, count), auth: {} });
  doc.securitySchemes = {};
  for (let i = 0; i < schemes; i++) {
    const http = version === "v1.0" ? { httpAuthSecurityScheme: { bearerFormat: "JWT" } } : { type: "http", bearerFormat: "JWT" };
    const valid = version === "v1.0" ? { httpAuthSecurityScheme: { scheme: "Bearer" } } : { type: "http", scheme: "bearer" };
    doc.securitySchemes[`tenant${i}Auth`] = i % 4 === 0 ? http : valid;
  }
  return doc;
};

const largeExpected = (version, schemes = 120) => {
  const expected = [];
  for (let i = 0; i < schemes; i += 4) {
    const name = `tenant${i}Auth`;
    expected.push([version === "v1.0" ? `securitySchemes.${name}.httpAuthSecurityScheme` : `securitySchemes.${name}`, httpNoScheme(name)]);
  }
  return expected.sort(byPathAndMessage);
};

const describeVersion = (version, fixtures) => {
  describe(`A2R019 (A2A ${version}): the authentication must define a scheme`, () => {
    let linter;

    beforeAll(async () => {
      linter = await linterForRule(RULE);
    });

    test("passes the ok example", async () => {
      expect(findings(await linter.run(fixtures.okExample))).toEqual([]);
    });

    test("reports the schemes of the fail example that define no usable scheme", async () => {
      expect(findings(await linter.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test.each(fixtures.failStructural)("reports %s", async (_, doc, expected) => {
      expect(findings(await linter.run(doc))).toEqual(expected);
    });

    test.each(fixtures.okStructural)("reports nothing for %s", async (_, doc) => {
      expect(findings(await linter.run(doc))).toEqual([]);
    });

    test.each(RELEASES[version])("A2A %s: passes with its own authentication and reports a card without it", async (release) => {
      const doc = realisticCard(version, { release });
      expect(findings(await linter.run(doc))).toEqual([]);
      AUTH_KEYS.forEach((key) => delete doc[key]);
      expect(findings(await linter.run(doc))).toEqual([["", noAuth()]]);
    });

    test("ignores functionOptions", async () => {
      const configured = await linterForRule(RULE, { functionOptions: { "allowed-schemes": "Basic", pattern: "^x$" } });
      expect(findings(await configured.run(fixtures.failExample))).toEqual(fixtures.failExpected);
    });

    test("JSON and YAML texts report the same findings as the parsed document", async () => {
      expect(findings(await linter.run(jsonDocument(fixtures.failExample)))).toEqual(fixtures.failExpected);
      expect(findings(await linter.run(yamlDocument(yamlText(fixtures.failExample))))).toEqual(fixtures.failExpected);
    });

    test("$ref is not resolved: a scheme given by $ref declares no type", async () => {
      const doc = withAuth(version, { securitySchemes: { tokenAuth: { $ref: "#/x-schemes/token" } }, "x-schemes": { token: { type: "http", scheme: "bearer" } } });
      expect(findings(await linter.run(doc))).toEqual([["securitySchemes.tokenAuth", noType("tokenAuth")]]);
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
  AUTH_KEYS,
  findings,
  noAuth,
  authNotObject,
  noSchemes,
  schemeNotText,
  schemesNotMap,
  schemesEmpty,
  notObject,
  severalTypes,
  wrapperNotObject,
  noType,
  unknownType,
  httpNoScheme,
  withAuth,
  okExample,
  failExample,
  FAIL_EXPECTED,
  structuralFail,
  structuralOk,
  largeCard,
  largeExpected,
  describeVersion,
};
