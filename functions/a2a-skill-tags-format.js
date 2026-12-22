/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string} options["naming-convention"] - kebab-case (default), snake_case, camelCase or UpperCamelCase. Letter
 *   case, spaces, hyphens, underscores and a trailing "case" are ignored, PascalCase is read as UpperCamelCase and
 *   lowerCamelCase as camelCase; any other value falls back to kebab-case
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result per tag of a skill of the root skills list
 *   that is not a non-empty string or does not follow the convention (reported on the tag). Skills that are not objects
 *   and tags that are not a list are ignored
 */
const DEFAULT_CONVENTION = "kebab";

const CASES = {
  snake: /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/,
  kebab: /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
  camel: /^[a-z][a-zA-Z0-9]*$/,
  uppercamel: /^[A-Z][a-zA-Z0-9]*$/,
};

const ALIASES = { lowercamel: "camel", pascal: "uppercamel" };

const LABELS = {
  snake: "snake_case",
  kebab: "kebab-case",
  camel: "camelCase",
  uppercamel: "UpperCamelCase",
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const resolveConvention = (options) => {
  const value = isObject(options) ? options["naming-convention"] : undefined;
  if (typeof value !== "string") return DEFAULT_CONVENTION;
  const normalized = value.toLowerCase().replace(/[\s_-]/g, "").replace(/case$/, "");
  if (has(CASES, normalized)) return normalized;
  return has(ALIASES, normalized) ? ALIASES[normalized] : DEFAULT_CONVENTION;
};

module.exports = (card, options, context) => {
  if (!isObject(card) || !Array.isArray(card.skills)) return [];

  const convention = resolveConvention(options);
  const pattern = CASES[convention];
  const label = LABELS[convention];
  const errors = [];

  card.skills.forEach((skill, skillIndex) => {
    if (!isObject(skill) || !Array.isArray(skill.tags)) return;

    skill.tags.forEach((tag, tagIndex) => {
      const path = [...context.path, "skills", skillIndex, "tags", tagIndex];
      if (typeof tag !== "string" || tag === "") {
        errors.push({ message: `Skill tag must be a non-empty ${label} string.`, path });
      } else if (!pattern.test(tag)) {
        errors.push({ message: `Skill tag '${tag}' must be ${label}.`, path });
      }
    });
  });

  return errors;
};
