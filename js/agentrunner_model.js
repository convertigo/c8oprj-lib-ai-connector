/*
 * lib_AIConnector: the models a job declares itself (vibe.config.models of the job doc), for AgentRunnerJob's
 * model_config: the daemon accepts a vibe.model outside its catalog (AGENTRUNNER_MODELS) when the job declares it there,
 * and the executor merges it into its Vibe configuration. Each entry: { alias, name, provider (a provider of the chart's
 * Vibe defaults, litellm for the gateway), input_price, output_price (per million tokens: the budget max_price needs
 * them), max_context_length }. Anything else is dropped; no secret belongs here.
 */
var AgentRunnerModel = (function() {
	var NAME = /^[A-Za-z0-9][A-Za-z0-9_.\/:-]{0,119}$/;

	function text(value) {
		return value === null || typeof value === "undefined" ? "" : String(value).replace(/^\s+|\s+$/g, "");
	}

	// The vibe.config of a job from the JSON text of model_config (a list), or null: nothing to declare.
	function config(raw) {
		var listed;
		try {
			listed = text(raw) === "" ? [] : JSON.parse(text(raw));
		} catch (e) {
			throw "model_config must be a JSON list of models";
		}
		if (!(listed instanceof Array)) {
			listed = [listed];
		}
		var models = [];
		for (var i = 0; i < listed.length; i++) {
			var m = listed[i];
			if (!m || typeof m !== "object" || !NAME.test(text(m.name))) {
				throw "model_config: each model needs a name (the model id of its provider)";
			}
			var entry = { alias: NAME.test(text(m.alias)) ? text(m.alias) : text(m.name), name: text(m.name), provider: NAME.test(text(m.provider)) ? text(m.provider) : "litellm" };
			["input_price", "output_price", "max_context_length"].forEach(function(key) {
				var n = Number(m[key]);
				if (text(m[key]) !== "" && !isNaN(n) && n >= 0) { entry[key] = n; }
			});
			models.push(entry);
		}
		return models.length ? { models: models } : null;
	}

	return { config: config };
})();
