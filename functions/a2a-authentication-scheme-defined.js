/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options (none)
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result when the card declares neither
 *   authentication (v0.1) nor securitySchemes (v0.2 onwards); for authentication, one when it is not an object or does
 *   not list any scheme, and one per scheme that is not a non-empty string; for securitySchemes, one when it is not a
 *   non-empty map, and one per entry that is not an object, declares no type or more than one (v1.0 wrappers such as
 *   httpAuthSecurityScheme), an unknown type, or is an HTTP scheme without a non-empty scheme. Names are compared ignoring
 *   letter case, hyphens and underscores, so ProtoJSON names (security_schemes, http_auth_security_scheme) are read too
 */
const TYPES = { apikey: "apiKey", http: "http", oauth2: "oauth2", openidconnect: "openIdConnect", mutualtls: "mutualTLS" };

const WRAPPERS = {
  apikeysecurityscheme: "apiKey",
  httpauthsecurityscheme: "http",
  oauth2securityscheme: "oauth2",
  openidconnectsecurityscheme: "openIdConnect",
  mtlssecurityscheme: "mutualTLS",
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const normalize = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
const isText = (value) => typeof value === "string" && value.trim() !== "";

const keyOf = (object, name) => {
  const key = normalize(name);
  const match = Object.keys(object).find((property) => normalize(property) === key && object[property] !== undefined);
  return match === undefined ? null : match;
};

const checkAuthentication = (authentication, path) => {
  if (!isObject(authentication)) {
    return [{ message: "authentication must be an object that lists at least one scheme in schemes.", path }];
  }
  const schemesKey = keyOf(authentication, "schemes");
  if (schemesKey === null) return [{ message: "authentication must list at least one scheme in schemes.", path }];

  const schemes = authentication[schemesKey];
  const schemesPath = [...path, schemesKey];
  if (!Array.isArray(schemes) || schemes.length === 0) {
    return [{ message: "authentication must list at least one scheme in schemes.", path: schemesPath }];
  }
  return schemes
    .map((scheme, index) => (isText(scheme) ? null : { message: "Authentication scheme must be a non-empty string.", path: [...schemesPath, index] }))
    .filter(Boolean);
};

const checkHttpScheme = (name, holder, path) => {
  const schemeKey = keyOf(holder, "scheme");
  if (schemeKey !== null && isText(holder[schemeKey])) return [];
  return [{ message: `Security scheme '${name}' of type http must define its scheme, e.g. Bearer.`, path: schemeKey === null ? path : [...path, schemeKey] }];
};

const checkSecurityScheme = (name, scheme, path) => {
  if (!isObject(scheme)) return [{ message: `Security scheme '${name}' must be an object.`, path }];

  const wrappers = Object.keys(scheme).filter((property) => WRAPPERS[normalize(property)] && scheme[property] !== undefined);
  if (wrappers.length > 1) return [{ message: `Security scheme '${name}' must declare exactly one scheme type.`, path }];
  if (wrappers.length === 1) {
    const [wrapper] = wrappers;
    const wrapperPath = [...path, wrapper];
    if (!isObject(scheme[wrapper])) return [{ message: `Security scheme '${name}' must declare ${wrapper} as an object.`, path: wrapperPath }];
    return WRAPPERS[normalize(wrapper)] === "http" ? checkHttpScheme(name, scheme[wrapper], wrapperPath) : [];
  }

  const typeKey = keyOf(scheme, "type");
  if (typeKey === null) return [{ message: `Security scheme '${name}' must declare its type.`, path }];

  const type = scheme[typeKey];
  if (typeof type !== "string" || !TYPES[normalize(type)]) {
    return [{ message: `Security scheme '${name}' has an unknown type ${JSON.stringify(type)}.`, path: [...path, typeKey] }];
  }
  return TYPES[normalize(type)] === "http" ? checkHttpScheme(name, scheme, path) : [];
};

const checkSecuritySchemes = (schemes, path) => {
  if (!isObject(schemes)) return [{ message: "securitySchemes must map each name to a security scheme.", path }];
  const names = Object.keys(schemes).filter((name) => schemes[name] !== undefined);
  if (names.length === 0) return [{ message: "securitySchemes must define at least one security scheme.", path }];
  return names.flatMap((name) => checkSecurityScheme(name, schemes[name], [...path, name]));
};

module.exports = (card, options, context) => {
  if (!isObject(card)) return [];

  const authenticationKey = keyOf(card, "authentication");
  const securitySchemesKey = keyOf(card, "securitySchemes");

  if (authenticationKey === null && securitySchemesKey === null) {
    return [{ message: "The Agent Card must declare at least one authentication scheme: authentication in v0.1, securitySchemes from v0.2.", path: [...context.path] }];
  }

  return [
    ...(authenticationKey === null ? [] : checkAuthentication(card[authenticationKey], [...context.path, authenticationKey])),
    ...(securitySchemesKey === null ? [] : checkSecuritySchemes(card[securitySchemesKey], [...context.path, securitySchemesKey])),
  ];
};
