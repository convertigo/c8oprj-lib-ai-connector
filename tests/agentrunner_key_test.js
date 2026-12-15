// Unit tests of js/agentrunner_key.js: the key of an AgentRunner job. Run: tests/run.sh
var projectDir = String(java.lang.System.getProperty("ai.projectDir"));
load(projectDir + "/js/agentrunner_key.js");
var passed = 0, failures = [];
function eq(actual, expected, message) {
  var a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) { throw new Error((message || "values differ") + "\n      expected: " + e + "\n      actual:   " + a); }
}
function test(name, body) {
  try { body(); passed++; print("  ok   " + name); } catch (e) { failures.push(name); print("  FAIL " + name + "\n      " + (e && e.message ? e.message : e)); }
}
var TIGO = "sk-tigo-" + new Array(30).join("t");
var onConvertigo = function() { return { url: "https://llm.convertigo.com/v1/", present: true, key: TIGO }; };

test("the caller's key first, then the symbol of lib_AIConnector", function() {
  AgentRunnerKey.__setHooks({ tigo: onConvertigo });
  eq(AgentRunnerKey.resolve({ apiKey: " sk-client ", symbolKey: "sk-symbol" }), { key: "sk-client", source: "api_key" });
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "sk-symbol" }), { key: "sk-symbol", source: "symbol" });
});

test("no key of its own: the server's Tigo key, when the Tigo gateway is the cluster's one", function() {
  AgentRunnerKey.__setHooks({ tigo: onConvertigo });
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "" }), { key: TIGO, source: "tigo" }, "default gateway of the cluster: the Convertigo gateway");
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "", gatewayUrl: "https://LLM.convertigo.com/v1" }).source, "tigo");
});

test("a Tigo key is never sent to another gateway, and without the Bridge nothing changes", function() {
  AgentRunnerKey.__setHooks({ tigo: function() { return { url: "https://other.example.test/v1", present: true, key: TIGO }; } });
  var other = AgentRunnerKey.resolve({ apiKey: "", symbolKey: "" });
  eq([other.key, other.source, other.reason], ["", "none", "gateway"]);
  eq(AgentRunnerKey.missingMessage(other).indexOf(TIGO), -1, "the message never holds the key");
  eq(/not the gateway of the AgentRunner cluster/.test(AgentRunnerKey.missingMessage(other)), true);
  AgentRunnerKey.__setHooks({ tigo: onConvertigo });
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "", gatewayUrl: "https://gateway.customer.test/v1" }).reason, "gateway", "a cluster on another gateway");
  AgentRunnerKey.__setHooks({ tigo: function() { return null; } });
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "" }), { key: "", source: "none", reason: "nobridge" });
  AgentRunnerKey.__setHooks({ tigo: function() { return { url: "https://llm.convertigo.com/v1", present: false, key: "" }; } });
  eq(AgentRunnerKey.resolve({ apiKey: "", symbolKey: "" }).reason, "nokey");
});

print("\n" + passed + " passed, " + failures.length + " failed");
if (failures.length) { java.lang.System.exit(1); }
