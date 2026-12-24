/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string|string[]} options["required-sections"] - Comma-separated top-level sections the card must declare (default
 *   "capabilities,authentication,defaultInputModes,defaultOutputModes,skills"). Names are compared ignoring letter case,
 *   spaces, hyphens and underscores, so the ProtoJSON names (default_input_modes) match too. Sections renamed between A2A
 *   versions are equivalent: authentication (v0.1) and securitySchemes (v0.2 onwards), security (v0.2-v0.3) and
 *   securityRequirements (v1.0), url (v0.x) and supportedInterfaces (v1.0). A blank value requires nothing; any other
 *   non-string value falls back to the default
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result per required section that is missing
 *   (reported on the card) or empty: null, a blank string, an empty list or an empty object (reported on the section)
 */
const DEFAULT_SECTIONS = "capabilities,authentication,defaultInputModes,defaultOutputModes,skills";

const EQUIVALENT_SECTIONS = [
  ["authentication", "securityschemes"],
  ["security", "securityrequirements"],
  ["url", "supportedinterfaces"],
];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const normalize = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, "");

const parseList = (value) => {
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
  return typeof value === "string" ? value.split(",") : DEFAULT_SECTIONS.split(",");
};

const requiredSections = (options) => {
  const value = isObject(options) ? options["required-sections"] : undefined;
  const list = value === undefined || value === null ? DEFAULT_SECTIONS.split(",") : parseList(value);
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

const namesFor = (section) => {
  const key = normalize(section);
  const group = EQUIVALENT_SECTIONS.find((names) => names.includes(key));
  return group || [key];
};

const isEmpty = (value) =>
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0) ||
  (isObject(value) && Object.keys(value).length === 0);

module.exports = (card, options, context) => {
  if (!isObject(card)) return [];

  const errors = [];
  requiredSections(options).forEach((section) => {
    const names = namesFor(section);
    const declared = Object.keys(card).filter((property) => names.includes(normalize(property)) && card[property] !== undefined);

    if (declared.length === 0) {
      errors.push({ message: `Section '${section}' must be declared.`, path: [...context.path] });
    } else if (declared.every((property) => isEmpty(card[property]))) {
      errors.push({ message: `Section '${section}' must not be empty.`, path: [...context.path, declared[0]] });
    }
  });
  return errors;
};
