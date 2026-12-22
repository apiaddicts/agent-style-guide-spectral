const { linterForRule } = require("../../helpers/utils");
const { RULE, findings, badTag, tagged, withSkills, failExpected, describeVersion } = require("../../helpers/rules/a2r023-skill-tags-format");
const okExample = require("./A2R023/ok-example");
const failExample = require("./A2R023/fail-example");
const failStructural = require("./A2R023/fail-structural-edges");
const okStructural = require("./A2R023/ok-structural-edges");
const failLarge = require("./A2R023/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: failExpected("v0.1"), failStructural, okStructural, failLarge });

describe("A2R023 (A2A v0.1): tags of real agents", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the tags of the official samples are kebab-case", async () => {
    const doc = withSkills("v0.1", [tagged("v0.1", ["maps", "routing", "navigation", "directions", "traffic"]), tagged("v0.1", ["research", "citations", "academic"], "academic-research")]);
    expect(findings(await linter.run(doc))).toEqual([]);
  });

  test("a tag with a space, written as a phrase, is reported", async () => {
    expect(findings(await linter.run(withSkills("v0.1", [tagged("v0.1", ["real time"])])))).toEqual([["skills.0.tags.0", badTag("real time")]]);
  });

  test("tags are optional in v0.1: a skill without them is not reported", async () => {
    expect(findings(await linter.run(withSkills("v0.1", [{ id: "flight-search", name: "Flight Search" }])))).toEqual([]);
  });
});
