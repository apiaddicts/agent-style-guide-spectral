const { linterForRule } = require("../../helpers/utils");
const { RULE, OPTION, findings, badId, plain, withSkills, failExpected, describeVersion } = require("../../helpers/rules/a2r021-skill-id-format");
const okExample = require("./A2R021/ok-example");
const failExample = require("./A2R021/fail-example");
const failStructural = require("./A2R021/fail-structural-edges");
const okStructural = require("./A2R021/ok-structural-edges");
const failLarge = require("./A2R021/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });

describe("A2R021 (A2A v0.3): skills with their own security", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test("security on the skill does not change the check of its id", async () => {
    const secured = { ...plain("v0.3", "CreateEmployee"), security: [{ bearerAuth: ["hr:write"] }] };
    expect(findings(await linter.run(withSkills("v0.3", [secured])))).toEqual([["skills.0.id", badId("CreateEmployee")]]);
  });
});
