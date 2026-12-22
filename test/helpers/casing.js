const S = "snake";
const C = "camel";
const K = "kebab";
const U = "uppercamel";

const LABELS = {
  snake: "snake_case",
  camel: "camelCase",
  kebab: "kebab-case",
  uppercamel: "UpperCamelCase",
};
const CONVENTIONS = Object.keys(LABELS);

const NAMES = [
  ["search", [S, C, K]],
  ["a", [S, C, K]],
  ["maps", [S, C, K]],
  ["x1", [S, C, K]],
  ["oauth2", [S, C, K]],
  ["route-optimizer-traffic", [K]],
  ["custom-map-generator", [K]],
  ["flight-search", [K]],
  ["push-notifications", [K]],
  ["get-file-contents-v2", [K]],
  ["verify-2fa", [K]],
  ["s3-upload", [K]],
  ["route_optimizer_traffic", [S]],
  ["flight_search", [S]],
  ["get_file_contents_v2", [S]],
  ["verify_2fa", [S]],
  ["s3_upload", [S]],
  ["routeOptimizerTraffic", [C]],
  ["flightSearch", [C]],
  ["getFileContentsV2", [C]],
  ["getHTTPStatus", [C]],
  ["verify2FA", [C]],
  ["s3Upload", [C]],
  ["RouteOptimizerTraffic", [U]],
  ["FlightSearch", [U]],
  ["HTTPStatus", [U]],
  ["GetFileContentsV2", [U]],
  ["S3Upload", [U]],
  ["A", [U]],
  ["ROUTE_OPTIMIZER", []],
  ["Route_Optimizer", []],
  ["Route-Optimizer", []],
  ["route--optimizer", []],
  ["-route-optimizer", []],
  ["route-optimizer-", []],
  ["route__optimizer", []],
  ["_route_optimizer", []],
  ["route_optimizer_", []],
  ["route_optimizer-v2", []],
  ["routeOptimizer_v2", []],
  ["route.optimizer", []],
  ["route optimizer", []],
  ["Route Optimizer", []],
  [" route-optimizer", []],
  ["route-optimizer ", []],
  ["route-optimizer\n", []],
  ["2fa-verify", []],
  ["2faVerify", []],
  ["optimización-rutas", []],
  ["route-optimizer-\u{1F697}", []],
  ["route:optimizer", []],
  ["route/optimizer", []],
  ["route$optimizer", []],
  ["route-opti\u200bmizer", []],
  [" ", []],
];

const LABELLED = new Map(NAMES);

const acceptedBy = (name) => {
  if (!LABELLED.has(name)) throw new Error(`Name ${JSON.stringify(name)} has no hand-written label in NAMES`);
  return LABELLED.get(name);
};

const OPTION_READS = [
  ["kebab-case", K],
  ["KEBAB-CASE", K],
  [" kebab ", K],
  ["kebab case", K],
  ["Kebab_Case", K],
  ["snake_case", S],
  ["snake", S],
  ["Snake-Case", S],
  ["camelCase", C],
  ["camel", C],
  ["lowerCamelCase", C],
  ["CAMELCASE", C],
  ["UpperCamelCase", U],
  ["upper camel case", U],
  ["PascalCase", U],
  ["pascal", U],
];

const OPTION_FALLBACKS = [[undefined], [null], [""], ["   "], ["case"], ["SCREAMING_SNAKE_CASE"], ["dot.case"], ["camel-case-strict"], [42], [true], [["camelCase"]], [{ value: "camelCase" }]];

const ONE_OF_EACH = ["route-optimizer", "route_optimizer", "routeOptimizer", "RouteOptimizer"];
const ONE_OF_EACH_ACCEPTED = { "route-optimizer": [K], route_optimizer: [S], routeOptimizer: [C], RouteOptimizer: [U] };

const STYLES = {
  kebab: (words) => words.join("-"),
  snake: (words) => words.join("_"),
  camel: (words) => words[0] + words.slice(1).map((w) => w[0].toUpperCase() + w.slice(1)).join(""),
  uppercamel: (words) => words.map((w) => w[0].toUpperCase() + w.slice(1)).join(""),
  screaming: (words) => words.join("_").toUpperCase(),
  dotted: (words) => words.join("."),
};
const STYLE_ACCEPTED_BY = { kebab: [K], snake: [S], camel: [C], uppercamel: [U], screaming: [], dotted: [] };

module.exports = {
  S,
  C,
  K,
  U,
  LABELS,
  CONVENTIONS,
  NAMES,
  acceptedBy,
  OPTION_READS,
  OPTION_FALLBACKS,
  ONE_OF_EACH,
  ONE_OF_EACH_ACCEPTED,
  STYLES,
  STYLE_ACCEPTED_BY,
};
