/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options
 * @param {string} options.pattern - Regular expression the name must match (default ^[A-Za-z][A-Za-z0-9 _-]*$), written
 *   either bare or as /source/flags (e.g. /^[a-z ]+$/i). The match is unanchored unless the expression anchors itself.
 *   A blank, non-string or invalid expression falls back to the default
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result when the card has no name (reported on the
 *   card), a name that is not a non-empty string, or a name that does not match the pattern (reported on the name)
 */
const DEFAULT_PATTERN = "^[A-Za-z][A-Za-z0-9 _-]*$";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const compile = (source) => {
  if (typeof source !== "string" || source.trim() === "") return null;
  const literal = /^\/(.+)\/([a-z]*)$/s.exec(source);
  try {
    return literal ? new RegExp(literal[1], literal[2].replace(/[gy]/g, "")) : new RegExp(source);
  } catch (error) {
    return null;
  }
};

const resolvePattern = (options) => {
  const source = isObject(options) ? options.pattern : undefined;
  const regex = compile(source);
  return regex ? { regex, source } : { regex: new RegExp(DEFAULT_PATTERN), source: DEFAULT_PATTERN };
};

module.exports = (card, options, context) => {
  if (!isObject(card)) return [];

  const { regex, source } = resolvePattern(options);

  if (!Object.prototype.hasOwnProperty.call(card, "name") || card.name === undefined) {
    return [{ message: `The Agent Card must have a name that matches the pattern ${JSON.stringify(source)}.`, path: [...context.path] }];
  }

  const { name } = card;
  const path = [...context.path, "name"];
  if (typeof name !== "string" || name === "") {
    return [{ message: `The Agent Card name must be a non-empty string that matches the pattern ${JSON.stringify(source)}.`, path }];
  }

  return regex.test(name) ? [] : [{ message: `The Agent Card name '${name}' must match the pattern ${JSON.stringify(source)}.`, path }];
};
