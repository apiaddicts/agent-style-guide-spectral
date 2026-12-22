/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string|string[]} options["allowed-schemes"] - Comma-separated authentication schemes the card may use (default
 *   "Bearer"), compared ignoring letter case. A blank or non-string value falls back to the default
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result per scheme that matches no allowed value. A
 *   v0.1 scheme (authentication.schemes) matches by its own string. A v0.2 onwards security scheme (securitySchemes)
 *   matches by its type (apiKey, http, oauth2, openIdConnect, mutualTLS, or the type of its v1.0 wrapper such as
 *   httpAuthSecurityScheme) and, for HTTP, also by its scheme (bearer, basic...) or its bearerFormat (JWT). Schemes
 *   without a type or an HTTP scheme are left to A2R019
 */
const DEFAULT_ALLOWED = "Bearer";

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
const lower = (value) => value.trim().toLowerCase();

const keyOf = (object, name) => {
  const key = normalize(name);
  const match = Object.keys(object).find((property) => normalize(property) === key && object[property] !== undefined);
  return match === undefined ? null : match;
};

const allowedSchemes = (options) => {
  const value = isObject(options) ? options["allowed-schemes"] : undefined;
  const list = Array.isArray(value) ? value.filter(isText) : typeof value === "string" ? value.split(",").filter(isText) : [];
  const allowed = list.map((item) => item.trim());
  return allowed.length > 0 ? [...new Set(allowed)] : [DEFAULT_ALLOWED];
};

const describeSecurityScheme = (scheme, path) => {
  if (!isObject(scheme)) return null;

  const wrappers = Object.keys(scheme).filter((property) => WRAPPERS[normalize(property)] && scheme[property] !== undefined);
  if (wrappers.length > 1) return null;
  if (wrappers.length === 1) {
    const [wrapper] = wrappers;
    const type = WRAPPERS[normalize(wrapper)];
    if (type !== "http") return { type, path: [...path, wrapper] };
    return isObject(scheme[wrapper]) ? describeHttp(scheme[wrapper], [...path, wrapper]) : null;
  }

  const typeKey = keyOf(scheme, "type");
  if (typeKey === null || typeof scheme[typeKey] !== "string") return null;
  const type = TYPES[normalize(scheme[typeKey])];
  if (!type) return null;
  return type === "http" ? describeHttp(scheme, path) : { type, path: [...path, typeKey] };
};

const describeHttp = (holder, path) => {
  const schemeKey = keyOf(holder, "scheme");
  if (schemeKey === null || !isText(holder[schemeKey])) return null;
  const formatKey = keyOf(holder, "bearerFormat");
  const bearerFormat = formatKey !== null && isText(holder[formatKey]) ? holder[formatKey].trim() : null;
  return { type: "http", scheme: holder[schemeKey].trim(), bearerFormat, path: [...path, schemeKey] };
};

module.exports = (card, options, context) => {
  if (!isObject(card)) return [];

  const allowed = allowedSchemes(options);
  const accepted = new Set(allowed.map(lower));
  const list = allowed.join(", ");
  const errors = [];

  const authenticationKey = keyOf(card, "authentication");
  const authentication = authenticationKey === null ? undefined : card[authenticationKey];
  const schemesKey = isObject(authentication) ? keyOf(authentication, "schemes") : null;
  if (schemesKey !== null && Array.isArray(authentication[schemesKey])) {
    authentication[schemesKey].forEach((scheme, index) => {
      if (isText(scheme) && !accepted.has(lower(scheme))) {
        errors.push({
          message: `Authentication scheme '${scheme.trim()}' is not allowed. Allowed schemes: ${list}.`,
          path: [...context.path, authenticationKey, schemesKey, index],
        });
      }
    });
  }

  const securitySchemesKey = keyOf(card, "securitySchemes");
  const securitySchemes = securitySchemesKey === null ? undefined : card[securitySchemesKey];
  if (isObject(securitySchemes)) {
    Object.keys(securitySchemes).forEach((name) => {
      const described = describeSecurityScheme(securitySchemes[name], [...context.path, securitySchemesKey, name]);
      if (!described) return;
      const candidates = [described.type, described.scheme, described.bearerFormat].filter(Boolean).map(lower);
      if (candidates.some((candidate) => accepted.has(candidate))) return;
      const used = described.type === "http" ? described.scheme : described.type;
      errors.push({
        message: `Security scheme '${name}' uses '${used}', which is not allowed. Allowed schemes: ${list}.`,
        path: described.path,
      });
    });
  }

  return errors;
};
