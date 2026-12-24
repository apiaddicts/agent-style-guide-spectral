/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string} options["naming-convention"] - kebab-case (default), snake_case, camelCase or UpperCamelCase. Letter
 *   case, spaces, hyphens, underscores and a trailing "case" are ignored, PascalCase is read as UpperCamelCase and
 *   lowerCamelCase as camelCase; any other value falls back to kebab-case
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result per skill object of the root skills list that
 *   has no id (reported on the skill), an id that is not a non-empty string, or an id that does not follow the convention
 *   (reported on the id). Entries that are not objects are ignored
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

  card.skills.forEach((skill, index) => {
    if (!isObject(skill)) return;
    const path = [...context.path, "skills", index];

    if (!has(skill, "id") || skill.id === undefined) {
      errors.push({ message: `Skill must have a ${label} id.`, path });
      return;
    }

    const { id } = skill;
    if (typeof id !== "string" || id === "") {
      errors.push({ message: `Skill id must be a non-empty ${label} string.`, path: [...path, "id"] });
      return;
    }

    if (!pattern.test(id)) {
      errors.push({ message: `Skill id '${id}' must be ${label}.`, path: [...path, "id"] });
    }
  });

  return errors;
};
