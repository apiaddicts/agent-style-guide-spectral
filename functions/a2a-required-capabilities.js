/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string|string[]} options["required-capabilities"] - Comma-separated capabilities that must be enabled (default
 *   "streaming,pushNotifications"). Names are compared ignoring letter case, spaces, hyphens and underscores, so
 *   "push notifications" and the ProtoJSON name "push_notifications" both mean pushNotifications. A blank value requires
 *   nothing; any other non-string value falls back to the default
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result when capabilities is missing or is not an
 *   object, otherwise one per required capability that is absent (reported on capabilities) or not enabled (reported on
 *   the capability). A capability is enabled when it is true, or a non-empty list such as extensions
 */
const DEFAULT_CAPABILITIES = "streaming,pushNotifications";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const normalize = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, "");

const parseList = (value) => {
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
  return typeof value === "string" ? value.split(",") : DEFAULT_CAPABILITIES.split(",");
};

const requiredCapabilities = (options) => {
  const value = isObject(options) ? options["required-capabilities"] : undefined;
  const list = value === undefined || value === null ? DEFAULT_CAPABILITIES.split(",") : parseList(value);
  const seen = new Set();
  return list
    .map((item) => item.trim())
    .filter((item) => {
      const key = normalize(item);
      if (key === "" || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const isEnabled = (value) => value === true || (Array.isArray(value) && value.length > 0);

const findCapability = (capabilities, name) => {
  const key = normalize(name);
  const match = Object.keys(capabilities).find((property) => normalize(property) === key && capabilities[property] !== undefined);
  return match === undefined ? null : match;
};

module.exports = (card, options, context) => {
  if (!isObject(card)) return [];

  const required = requiredCapabilities(options);
  if (required.length === 0) return [];

  const list = required.join(", ");
  const capabilitiesKey = Object.prototype.hasOwnProperty.call(card, "capabilities") ? "capabilities" : null;
  const capabilities = capabilitiesKey ? card.capabilities : undefined;

  if (!isObject(capabilities)) {
    const path = capabilities === undefined ? [...context.path] : [...context.path, "capabilities"];
    return [{ message: `The Agent Card must declare the capabilities object with ${list} enabled.`, path }];
  }

  const errors = [];
  required.forEach((name) => {
    const property = findCapability(capabilities, name);
    if (property === null) {
      errors.push({ message: `Capability '${name}' must be declared and enabled.`, path: [...context.path, "capabilities"] });
    } else if (!isEnabled(capabilities[property])) {
      errors.push({ message: `Capability '${name}' must be enabled (true).`, path: [...context.path, "capabilities", property] });
    }
  });
  return errors;
};
