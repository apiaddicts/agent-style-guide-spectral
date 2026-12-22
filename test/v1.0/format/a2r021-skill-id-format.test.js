const { linterForRule } = require("../../helpers/utils");
const { RULE, OPTION, findings, badId, plain, withSkills, failExpected, describeVersion } = require("../../helpers/rules/a2r021-skill-id-format");
const okExample = require("./A2R021/ok-example");
const failExample = require("./A2R021/fail-example");
const failStructural = require("./A2R021/fail-structural-edges");
const okStructural = require("./A2R021/ok-structural-edges");
const failLarge = require("./A2R021/fail-large-generated");

describeVersion("v1.0", { okExample, failExample, failExpected: failExpected("v1.0"), failStructural, okStructural, failLarge });

describe("A2R021 (A2A v1.0): ids of the official sample", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("the ids of the official v1.0 samples are kebab-case", async () => {
    const skills = ["route-optimizer-traffic", "custom-map-generator", "academic-research"].map((id) => plain("v1.0", id));
    expect(findings(await linter.run(withSkills("v1.0", skills)))).toEqual([]);
  });

  test("securityRequirements on the skill does not change the check of its id", async () => {
    const secured = { ...plain("v1.0", "route_optimizer"), securityRequirements: [{ schemes: { bearerAuth: { list: [] } } }] };
    expect(findings(await linter.run(withSkills("v1.0", [secured])))).toEqual([["skills.0.id", badId("route_optimizer")]]);
  });
});
