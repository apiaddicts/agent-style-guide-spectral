const { linterForRule } = require("../../helpers/utils");
const { RULE, OPTION, findings, badId, plain, withSkills, failExpected, describeVersion } = require("../../helpers/rules/a2r021-skill-id-format");
const okExample = require("./A2R021/ok-example");
const failExample = require("./A2R021/fail-example");
const failStructural = require("./A2R021/fail-structural-edges");
const okStructural = require("./A2R021/ok-structural-edges");
const failLarge = require("./A2R021/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: failExpected("v0.2"), failStructural, okStructural, failLarge });

describe("A2R021 (A2A v0.2): dotted and versioned ids", () => {
  let linter;

  beforeAll(async () => {
    linter = await linterForRule(RULE);
  });

  test.each([
    ["currency.convert", "kebab-case", "kebab", true],
    ["convert-currency-v2", "kebab-case", "kebab", false],
    ["convert_currency_v2", "snake_case", "snake", false],
    ["convert_currency_v2", "kebab-case", "kebab", true],
    ["convertCurrencyV2", "camelCase", "camel", false],
  ])("the id %s under %s", async (id, value, convention, reported) => {
    const configured = await linterForRule(RULE, { functionOptions: { [OPTION]: value } });
    expect(findings(await configured.run(withSkills("v0.2", [plain("v0.2", id)])))).toEqual(reported ? [["skills.0.id", badId(id, convention)]] : []);
  });
});
