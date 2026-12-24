const { failExpected, describeVersion } = require("../../helpers/rules/a2r011-skill-name-pattern");
const okExample = require("./A2R011/ok-example");
const failExample = require("./A2R011/fail-example");
const failStructural = require("./A2R011/fail-structural-edges");
const okStructural = require("./A2R011/ok-structural-edges");
const failLarge = require("./A2R011/fail-large-generated");

describeVersion("v0.2", { okExample, failExample, failExpected: failExpected("v0.2"), failStructural, okStructural, failLarge });
