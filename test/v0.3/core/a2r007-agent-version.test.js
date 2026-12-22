const { failExpected, describeVersion } = require("../../helpers/rules/a2r007-agent-version");
const okExample = require("./A2R007/ok-example");
const failExample = require("./A2R007/fail-example");
const failStructural = require("./A2R007/fail-structural-edges");
const okStructural = require("./A2R007/ok-structural-edges");
const failLarge = require("./A2R007/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });
