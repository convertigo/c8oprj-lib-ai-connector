// Unit tests of js/agentrunner_model.js: the models a job declares itself. Run: tests/run.sh
var projectDir = String(java.lang.System.getProperty("ai.projectDir"));
load(projectDir + "/js/agentrunner_model.js");
var passed = 0, failures = [];
function eq(actual, expected, message) {
  var a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) { throw new Error((message || "values differ") + "\n      expected: " + e + "\n      actual:   " + a); }
}
function test(name, body) {
  try { body(); passed++; print("  ok   " + name); } catch (e) { failures.push(name); print("  FAIL " + name + "\n      " + (e && e.message ? e.message : e)); }
}
test("a model outside the catalog, declared with its provider and prices", function() {
  eq(AgentRunnerModel.config(JSON.stringify([{ alias: "mistral/deepseek-v4-1-flash-1017", name: "mistral/deepseek-v4-1-flash-1017", input_price: 0.3, output_price: 1.2, max_context_length: 1000000, api_key: "x" }])),
    { models: [{ alias: "mistral/deepseek-v4-1-flash-1017", name: "mistral/deepseek-v4-1-flash-1017", provider: "litellm", input_price: 0.3, output_price: 1.2, max_context_length: 1000000 }] }, "anything else is dropped");
});
test("nothing to declare, or a wrong list", function() {
  eq(AgentRunnerModel.config(""), null);
  eq(AgentRunnerModel.config("[]"), null);
  var refused = function(raw) { try { AgentRunnerModel.config(raw); return false; } catch (e) { return true; } };
  eq([refused("{not json"), refused(JSON.stringify([{ alias: "a" }])), refused(JSON.stringify([{ name: "bad name" }]))], [true, true, true]);
});
print("\n" + passed + " passed, " + failures.length + " failed");
if (failures.length) { java.lang.System.exit(1); }
