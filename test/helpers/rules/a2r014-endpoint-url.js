const { card, realisticCard, largeSkills, findingsFor, without, byPathAndMessage } = require("../agent-card");
const { describeRule } = require("../describe-rule");

const RULE = "a2a:A2R014";

const findings = findingsFor(RULE);

const noEndpoint = () => "A2R014: The Agent Card must declare its endpoint URL: url up to v0.3, supportedInterfaces[].url in v1.0.";

const endpointKey = (version) => (version === "v1.0" ? "supportedInterfaces" : "url");
const withoutEndpoint = (version) => without(realisticCard(version), "url", "supportedInterfaces");
const at = (...paths) => paths.map((path) => [path, noEndpoint()]).sort(byPathAndMessage);

const okExample = (version) => realisticCard(version);
const failExample = (version) => withoutEndpoint(version);
const failExpected = () => at("");

const structuralFail = (version) => [
  ["an empty url", { ...withoutEndpoint(version), url: "" }, at("", "url")],
  ["a numeric url", { ...withoutEndpoint(version), url: 8080 }, at("", "url")],
  ["an empty supportedInterfaces", { ...withoutEndpoint(version), supportedInterfaces: [] }, at("", "supportedInterfaces")],
  ["an interface without url", { ...withoutEndpoint(version), supportedInterfaces: [{ protocolBinding: "JSONRPC", protocolVersion: "1.0" }] }, at("", "supportedInterfaces.0")],
  ["an interface with an empty url", { ...withoutEndpoint(version), supportedInterfaces: [{ url: "" }] }, at("", "supportedInterfaces.0.url")],
  ["additionalInterfaces, which do not replace url", { ...withoutEndpoint(version), additionalInterfaces: [{ url: "https://agent.example.com/a2a", transport: "JSONRPC" }] }, at("")],
  ["a URL key instead of url", { ...withoutEndpoint(version), URL: "https://agent.example.com/a2a" }, at("")],
];

const structuralOk = (version) => [
  ["a url", { ...withoutEndpoint(version), url: "https://agent.example.com/a2a" }],
  ["a supportedInterfaces entry with url", { ...withoutEndpoint(version), supportedInterfaces: [{ url: "https://agent.example.com/a2a/v1", protocolBinding: "JSONRPC" }] }],
  ["both forms during a migration", { ...withoutEndpoint(version), url: "https://agent.example.com/a2a", supportedInterfaces: [{ url: "https://agent.example.com/a2a/v1" }] }],
  ["an empty url next to a valid supportedInterfaces", { ...withoutEndpoint(version), url: "", supportedInterfaces: [{ url: "https://agent.example.com/a2a/v1" }] }],
  ["a url that is not a valid URL, which the rule does not check", { ...withoutEndpoint(version), url: "agent" }],
];

const breakRelease = (doc, release) => {
  delete doc.url;
  delete doc.supportedInterfaces;
  return at("");
};

const largeCard = (version) => {
  const doc = card(version, { name: "Enterprise Operations Agent", skills: largeSkills(version, 600) });
  delete doc.url;
  delete doc.supportedInterfaces;
  return doc;
};
const largeExpected = () => at("");

const versionCases = (version) => [[`the realistic card declares its endpoint in ${endpointKey(version)}`, realisticCard(version), []]];

const SPEC = { code: "A2R014", rule: RULE, title: "the Agent Card must declare its endpoint URL", findings, breakRelease, largeExpected, versionCases };

const describeVersion = (version, fixtures) => describeRule(SPEC, version, fixtures);

module.exports = { RULE, findings, noEndpoint, okExample, failExample, failExpected, structuralFail, structuralOk, largeCard, largeExpected, describeVersion };
