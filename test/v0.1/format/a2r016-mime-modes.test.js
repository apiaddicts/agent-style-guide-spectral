const { failExpected, describeVersion } = require("../../helpers/rules/a2r016-mime-modes");
const okExample = require("./A2R016/ok-example");
const failExample = require("./A2R016/fail-example");
const failStructural = require("./A2R016/fail-structural-edges");
const okStructural = require("./A2R016/ok-structural-edges");
const failLarge = require("./A2R016/fail-large-generated");

describeVersion("v0.1", { okExample, failExample, failExpected: failExpected("v0.1"), failStructural, okStructural, failLarge });
