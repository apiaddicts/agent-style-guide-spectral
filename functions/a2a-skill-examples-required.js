/**
 * @param {object} card - The Agent Card (given: "$", resolved: false)
 * @param {object} options - Function options (none)
 * @param {import('@stoplight/spectral-core').RulesetFunctionContext} context
 * @returns {Array<{message: string, path: Array<string|number>}>} one result per skill object of the root skills list
 *   without at least one example: examples is missing (reported on the skill), or is not a list, is empty or holds no
 *   non-blank string (reported on examples). Entries that are not objects are ignored
 */
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim() !== "";

const labelOf = (skill, index) => {
  if (isText(skill.id)) return `'${skill.id}'`;
  if (isText(skill.name)) return `'${skill.name}'`;
  return `at index ${index}`;
};

module.exports = (card, options, context) => {
  if (!isObject(card) || !Array.isArray(card.skills)) return [];

  const errors = [];
  card.skills.forEach((skill, index) => {
    if (!isObject(skill)) return;
    const path = [...context.path, "skills", index];
    const label = labelOf(skill, index);

    if (!Object.prototype.hasOwnProperty.call(skill, "examples") || skill.examples === undefined) {
      errors.push({ message: `Skill ${label} must provide at least one example.`, path });
    } else if (!Array.isArray(skill.examples) || !skill.examples.some(isText)) {
      errors.push({ message: `Skill ${label} must provide at least one non-empty example in examples.`, path: [...path, "examples"] });
    }
  });
  return errors;
};
