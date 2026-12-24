const { failExpected, describeVersion } = require("../../helpers/rules/a2r012-skill-description");
const okExample = require("./A2R012/ok-example");
const failExample = require("./A2R012/fail-example");
const failStructural = require("./A2R012/fail-structural-edges");
const okStructural = require("./A2R012/ok-structural-edges");
const failLarge = require("./A2R012/fail-large-generated");

describeVersion("v0.3", { okExample, failExample, failExpected: failExpected("v0.3"), failStructural, okStructural, failLarge });
