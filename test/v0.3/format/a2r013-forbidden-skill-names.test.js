const { failExpected, describeVersion } = require("../../helpers/rules/a2r013-forbidden-skill-names");
const okExample = require("./A2R013/ok-example");
const failExample = require("./A2R013/fail-example");
const failStructural = require("./A2R013/fail-structural-edges");
const okStructural = require("./A2R013/ok-structural-edges");
const failLarge = require("./A2R013/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });
