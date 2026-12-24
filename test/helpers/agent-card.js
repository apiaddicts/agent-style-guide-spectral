const VERSIONS = ["v0.1", "v0.2", "v0.3", "v1.0"];

const RELEASES = {
  "v0.1": ["0.1.0"],
  "v0.2": ["0.2.0", "0.2.1", "0.2.2", "0.2.3", "0.2.4", "0.2.5", "0.2.6"],
  "v0.3": ["0.3.0"],
  "v1.0": ["1.0.0", "1.0.1", "1.1.0-rc"],
};

const LATEST = { "v0.1": "0.1.0", "v0.2": "0.2.6", "v0.3": "0.3.0", "v1.0": "1.0.1" };

const lineOf = (release) => VERSIONS.find((version) => RELEASES[version].includes(release));

const atLeast = (release, other) => {
  const parse = (value) => value.replace(/-.*$/, "").split(".").map(Number);
  const [a, b] = [parse(release), parse(other)];
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const V01_SCHEME_NAMES = {
  bearer: "Bearer",
  basic: "Basic",
  apiKey: "ApiKey",
  oauth2: "OAuth2",
  openIdConnect: "OpenIdConnect",
  mutualTLS: "mTLS",
  jwt: "JWT",
};

const OPENAPI_SCHEMES = {
  bearer: () => ({ type: "http", scheme: "bearer", bearerFormat: "JWT", description: "JWT issued by the corporate identity provider." }),
  basic: () => ({ type: "http", scheme: "basic", description: "Service account credentials." }),
  digest: () => ({ type: "http", scheme: "digest" }),
  jwt: () => ({ type: "http", scheme: "bearer", bearerFormat: "JWT" }),
  apiKey: () => ({ type: "apiKey", in: "header", name: "X-API-Key", description: "Partner API key." }),
  oauth2: () => ({
    type: "oauth2",
    flows: { clientCredentials: { tokenUrl: "https://auth.example.com/oauth2/token", scopes: { "agent:invoke": "Invoke the agent." } } },
  }),
  openIdConnect: () => ({ type: "openIdConnect", openIdConnectUrl: "https://accounts.example.com/.well-known/openid-configuration" }),
  mutualTLS: () => ({ type: "mutualTLS", description: "Client certificate issued by the partner CA." }),
};

const PROTO_SCHEMES = {
  bearer: () => ({ httpAuthSecurityScheme: { scheme: "Bearer", bearerFormat: "JWT", description: "JWT issued by the corporate identity provider." } }),
  basic: () => ({ httpAuthSecurityScheme: { scheme: "Basic", description: "Service account credentials." } }),
  digest: () => ({ httpAuthSecurityScheme: { scheme: "Digest" } }),
  jwt: () => ({ httpAuthSecurityScheme: { scheme: "Bearer", bearerFormat: "JWT" } }),
  apiKey: () => ({ apiKeySecurityScheme: { location: "header", name: "X-API-Key", description: "Partner API key." } }),
  oauth2: () => ({
    oauth2SecurityScheme: { flows: { clientCredentials: { tokenUrl: "https://auth.example.com/oauth2/token", scopes: { "agent:invoke": "Invoke the agent." } } } },
  }),
  openIdConnect: () => ({ openIdConnectSecurityScheme: { openIdConnectUrl: "https://accounts.example.com/.well-known/openid-configuration" } }),
  mutualTLS: () => ({ mtlsSecurityScheme: { description: "Client certificate issued by the partner CA." } }),
};

const schemeName = (kind) => `${kind}Auth`;

const securityScheme = (version, kind) => (version === "v1.0" ? PROTO_SCHEMES[kind]() : OPENAPI_SCHEMES[kind]());

const authFor = (version, kinds = ["bearer"]) => {
  if (version === "v0.1") return { authentication: { schemes: kinds.map((kind) => V01_SCHEME_NAMES[kind] || kind) } };
  const securitySchemes = Object.fromEntries(kinds.map((kind) => [schemeName(kind), securityScheme(version, kind)]));
  if (version === "v1.0") {
    return { securitySchemes, securityRequirements: kinds.map((kind) => ({ schemes: { [schemeName(kind)]: { list: [] } } })) };
  }
  return { securitySchemes, security: kinds.map((kind) => ({ [schemeName(kind)]: [] })) };
};

const skill = (version, fields) => {
  const shaped = {
    id: fields.id,
    name: fields.name,
    description: fields.description,
    tags: fields.tags,
    examples: fields.examples,
  };
  if (fields.inputModes) shaped.inputModes = fields.inputModes;
  if (fields.outputModes) shaped.outputModes = fields.outputModes;
  if (fields.secured && version === "v0.3") shaped.security = [{ bearerAuth: ["skills:invoke"] }];
  if (fields.secured && version === "v1.0") shaped.securityRequirements = [{ schemes: { bearerAuth: { list: ["skills:invoke"] } } }];
  Object.keys(shaped).forEach((key) => shaped[key] === undefined && delete shaped[key]);
  return { ...shaped, ...(fields.extra || {}) };
};

const card = (version, fields = {}) => {
  const release = fields.release || LATEST[version];
  const host = fields.host || "agent.example.com";
  const base = {
    name: fields.name === undefined ? "Example Agent" : fields.name,
    description: fields.description || "Agent published through the GateBull developer portal.",
  };

  if (version === "v1.0") {
    base.supportedInterfaces = [
      { url: `https://${host}/a2a/v1`, protocolBinding: "JSONRPC", protocolVersion: release.replace(/^(\d+\.\d+).*/, "$1") },
      { url: `https://${host}/a2a/json`, protocolBinding: "HTTP+JSON", protocolVersion: release.replace(/^(\d+\.\d+).*/, "$1") },
    ];
  } else {
    if (atLeast(release, "0.2.5")) base.protocolVersion = release;
    base.url = `https://${host}/a2a`;
    if (atLeast(release, "0.2.4")) {
      base.preferredTransport = "JSONRPC";
      base.additionalInterfaces = [
        { url: `https://${host}/a2a`, transport: "JSONRPC" },
        { url: `https://${host}/a2a/rest`, transport: "HTTP+JSON" },
      ];
    }
  }

  base.provider = { organization: fields.organization || "Example Corp", url: `https://www.${host.replace(/^[^.]+\./, "")}` };
  if (version !== "v0.1" && atLeast(release, "0.2.2")) base.iconUrl = `https://${host}/icon.png`;
  base.version = fields.agentVersion || "1.4.2";
  base.documentationUrl = `https://docs.${host.replace(/^[^.]+\./, "")}/agents`;

  const capabilities = { streaming: true, pushNotifications: true };
  if (version !== "v1.0") capabilities.stateTransitionHistory = false;
  if (version !== "v0.1" && atLeast(release, "0.2.2")) {
    capabilities.extensions = [{ uri: "https://example.com/extensions/audit/v1", description: "Audit trail of every task.", required: false }];
  }
  if (version === "v1.0") capabilities.extendedAgentCard = true;
  if (release === "1.1.0-rc") capabilities.userArtifacts = false;
  base.capabilities = fields.capabilities === undefined ? capabilities : fields.capabilities;

  Object.assign(base, fields.auth === undefined ? authFor(version) : fields.auth);
  base.defaultInputModes = fields.defaultInputModes || ["text/plain", "application/json"];
  base.defaultOutputModes = fields.defaultOutputModes || ["text/plain", "application/json"];
  base.skills = fields.skills || [];

  if (version !== "v0.1" && version !== "v1.0" && atLeast(release, "0.2.1")) base.supportsAuthenticatedExtendedCard = true;
  if (version === "v0.3" || version === "v1.0") {
    base.signatures = [{ protected: "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpPU0UiLCJraWQiOiJrZXktMSJ9", signature: "QFdkNLNszlGj3z3u0YQGt_T9LixY3qtdQpZmsTdDHDe3fXV9y9" }];
  }
  return { ...base, ...(fields.extra || {}) };
};

const without = (object, ...keys) => {
  const copy = { ...object };
  keys.forEach((key) => delete copy[key]);
  return copy;
};

const DOMAINS = [
  ["orders", "Order management"],
  ["billing", "Billing"],
  ["shipping", "Shipping"],
  ["inventory", "Inventory"],
  ["support", "Customer support"],
  ["identity", "Identity"],
  ["analytics", "Analytics"],
  ["catalog", "Catalog"],
];
const ACTIONS = ["search", "create", "update", "cancel", "export", "summarize", "forecast", "reconcile"];

const largeSkills = (version, count, decorate = (fields) => fields) =>
  Array.from({ length: count }, (_, index) => {
    const [domain, label] = DOMAINS[index % DOMAINS.length];
    const action = ACTIONS[Math.floor(index / DOMAINS.length) % ACTIONS.length];
    const fields = decorate(
      {
        id: `${domain}-${action}-${index}`,
        name: `${label} ${action} ${index}`,
        description: `${label}: ${action} records for the account, batch ${index}.`,
        tags: [domain, action, `batch-${Math.floor(index / 50)}`],
        examples: [`Please ${action} the ${domain} records of last week.`, `{"domain": "${domain}", "action": "${action}", "page": ${index}}`],
        inputModes: ["text/plain", "application/json"],
        outputModes: ["application/json"],
        secured: index % 3 === 0,
      },
      index
    );
    return skill(version, fields);
  });

const REALISTIC = {
  "v0.1": {
    name: "Travel Concierge Agent",
    description: "Books flights and hotels and keeps itineraries up to date for corporate travellers.",
    host: "travel-agent.example.com",
    organization: "Example Travel Services",
    skills: [
      ["flight-search", "Flight Search", "Finds flights between two airports for the requested dates.", ["travel", "flights", "search"], ["Find a flight from MAD to JFK on 12 March returning 19 March."]],
      ["flight-booking", "Flight Booking", "Books a flight offer returned by the search skill.", ["travel", "flights", "booking"], ["Book offer 7f3a for Jane Doe."]],
      ["hotel-search", "Hotel Search", "Finds hotels near an address with the corporate rate.", ["travel", "hotels", "search"], ["Hotels near Times Square under 250 USD per night."]],
      ["hotel-booking", "Hotel Booking", "Books a room and returns the confirmation number.", ["travel", "hotels", "booking"], ["Book a double room at hotel 1182 for 3 nights."]],
      ["itinerary-summary", "Itinerary Summary", "Summarizes the upcoming trips of a traveller.", ["travel", "itinerary"], ["What trips do I have next month?"]],
      ["expense-report", "Expense Report", "Drafts the expense report of a finished trip.", ["travel", "expenses", "finance"], ["Draft the expense report of trip TR-2291."]],
    ],
  },
  "v0.2": {
    name: "Currency Exchange Agent",
    description: "Quotes and converts currencies with the treasury desk rates.",
    host: "fx-agent.example.com",
    organization: "Example Treasury",
    skills: [
      ["convert-currency", "Currency Conversion", "Converts an amount between two ISO 4217 currencies.", ["currency", "conversion"], ["How much is 100 USD in EUR?", "Convert 2500 GBP to JPY"]],
      ["exchange-rate", "Exchange Rate", "Returns the current rate of a currency pair.", ["currency", "rates"], ["Current EUR/USD rate"]],
      ["historical-rates", "Historical Rates", "Returns daily rates of a pair over a date range.", ["currency", "rates", "history"], ["EUR/CHF rates for January 2025"]],
      ["rate-alert", "Rate Alert", "Notifies when a pair crosses a threshold.", ["currency", "alerts", "push-notifications"], ["Alert me when USD/MXN goes above 20"]],
      ["treasury-report", "Treasury Report", "Builds the weekly exposure report per currency.", ["treasury", "reports"], ["Weekly exposure report for the EMEA entities"]],
      ["settlement-status", "Settlement Status", "Tracks the settlement of an FX trade.", ["treasury", "settlements"], ["Status of trade FX-88231"]],
      ["fx-forecast", "FX Forecast", "Forecasts a pair for the next 30 days.", ["currency", "forecast"], ["Forecast EUR/USD for next month"]],
    ],
  },
  "v0.3": {
    name: "HR Onboarding Agent",
    description: "Runs the onboarding of new employees: accounts, equipment, payroll and training.",
    host: "hr-agent.example.com",
    organization: "Example People Ops",
    skills: [
      ["create-employee", "Create Employee", "Creates the employee record in the HR system.", ["hr", "employees"], ["Create an employee record for Ana Ruiz starting 3 February."]],
      ["provision-accounts", "Provision Accounts", "Creates mail, chat and SSO accounts.", ["it", "accounts", "sso"], ["Provision accounts for employee E-10293."]],
      ["order-equipment", "Order Equipment", "Orders the laptop and peripherals of the role.", ["it", "equipment"], ["Order the standard engineering laptop for E-10293."]],
      ["setup-payroll", "Set Up Payroll", "Registers the employee in payroll with the contract data.", ["payroll", "finance"], ["Register E-10293 in payroll with the signed contract."]],
      ["assign-training", "Assign Training", "Assigns the mandatory training plan.", ["training", "compliance"], ["Assign the security awareness course to E-10293."]],
      ["onboarding-status", "Onboarding Status", "Reports the pending onboarding steps.", ["hr", "status"], ["Which onboarding steps are pending for E-10293?"]],
    ],
  },
  "v1.0": {
    name: "GeoSpatial Route Planner Agent",
    description: "Provides route planning, traffic analysis and custom map generation.",
    host: "georoute-agent.example.com",
    organization: "Example Geo Services",
    skills: [
      ["route-optimizer-traffic", "Traffic-Aware Route Optimizer", "Calculates the optimal driving route with real-time traffic.", ["maps", "routing", "traffic"], ["Plan a route from Mountain View to SFO avoiding tolls.", "{\"origin\": {\"lat\": 37.422, \"lng\": -122.084}}"]],
      ["custom-map-generator", "Personalized Map Generator", "Creates custom map images with points of interest.", ["maps", "visualization"], ["Map my road trip with all stops highlighted."]],
      ["travel-time-estimator", "Travel Time Estimator", "Estimates travel time for a departure time.", ["routing", "eta"], ["How long from Oakland to Palo Alto at 8am?"]],
      ["traffic-incidents", "Traffic Incidents", "Lists incidents along a route.", ["traffic", "incidents"], ["Incidents on I-280 northbound"]],
      ["geocode-address", "Geocode Address", "Converts an address into coordinates.", ["maps", "geocoding"], ["Coordinates of 1600 Amphitheatre Parkway"]],
      ["isochrone-map", "Isochrone Map", "Draws the area reachable within a time budget.", ["maps", "isochrones"], ["Area reachable in 20 minutes from downtown by bike"]],
      ["fleet-dispatch", "Fleet Dispatch", "Assigns deliveries to the nearest vehicles.", ["fleet", "dispatch", "routing"], ["Dispatch the 40 pending deliveries of the north depot."]],
    ],
  },
};

const realisticSkills = (version) =>
  REALISTIC[version].skills.map(([id, name, description, tags, examples], index) =>
    skill(version, { id, name, description, tags, examples, inputModes: ["text/plain", "application/json"], outputModes: ["application/json"], secured: index % 2 === 0 })
  );

const realisticCard = (version, fields = {}) => {
  const { name, description, host, organization } = REALISTIC[version];
  return card(version, { name, description, host, organization, skills: realisticSkills(version), ...fields });
};

const toYaml = (value, indent = "") => {
  if (Array.isArray(value)) {
    if (value.length === 0) return " []";
    return value
      .map((item) => {
        const rendered = toYaml(item, `${indent}  `);
        return `\n${indent}- ${rendered.startsWith("\n") ? rendered.trimStart() : rendered.trim()}`;
      })
      .join("");
  }
  if (isObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return " {}";
    return keys
      .map((key) => {
        const rendered = toYaml(value[key], `${indent}  `);
        return `\n${indent}${JSON.stringify(key)}:${rendered.startsWith("\n") ? rendered : ` ${rendered.trim()}`}`;
      })
      .join("");
  }
  return ` ${JSON.stringify(value)}`;
};
const yamlText = (value) => `${toYaml(value).trim()}\n`;

const byPathAndMessage = (a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);

const findingsFor = (rule) => (results) =>
  results
    .filter((r) => r.code === rule)
    .map((r) => [r.path.join("."), r.message])
    .sort(byPathAndMessage);

const timed = async (work) => {
  const started = Date.now();
  const value = await work();
  return { value, ms: Date.now() - started };
};

module.exports = {
  VERSIONS,
  RELEASES,
  LATEST,
  lineOf,
  atLeast,
  isObject,
  securityScheme,
  schemeName,
  authFor,
  skill,
  card,
  without,
  largeSkills,
  realisticSkills,
  realisticCard,
  yamlText,
  byPathAndMessage,
  findingsFor,
  timed,
};
