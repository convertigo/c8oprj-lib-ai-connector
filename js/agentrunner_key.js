/*
 * lib_AIConnector: the LLM key of an AgentRunner job (AgentRunnerJob), in this order:
 *   1. api_key, the key the caller gives (a client's own key);
 *   2. the symbol lib_AIConnector.agentrunner.api_key.secret (a default key for the jobs of this server);
 *   3. the server's Tigo key, given by lib_ConvertigoAgentBridge (Private sequence agent_gateway_credential: the symbol
 *      agentbridge.gateway.apikey.secret, else the key file agents/convertigo/llm-api-key), only when the gateway Tigo uses
 *      is the gateway of the AgentRunner cluster (symbol lib_AIConnector.agentrunner.gateway_url, default the Convertigo
 *      gateway): a Tigo key is never sent to another endpoint. Without lib_ConvertigoAgentBridge, as before: no key.
 * The key is never logged nor returned anywhere but to the caller, which encrypts it for the daemon.
 */
var AgentRunnerKey = (function() {
	var CONVERTIGO_GATEWAY = "https://llm.convertigo.com/v1";
	// test hook: { tigo: function() -> { url, present, key } | null }
	var hooks = {};

	function text(value) {
		return value === null || typeof value === "undefined" ? "" : String(value).replace(/^\s+|\s+$/g, "");
	}

	function sameGateway(a, b) {
		return text(a).replace(/\/+$/, "").toLowerCase() === text(b).replace(/\/+$/, "").toLowerCase();
	}

	// The server's Tigo gateway and key, from lib_ConvertigoAgentBridge; null when the project or its sequence is missing.
	function tigo() {
		if (hooks.tigo) {
			return hooks.tigo();
		}
		try {
			var dbom = com.twinsoft.convertigo.engine.Engine.theApp.databaseObjectsManager;
			if (dbom.getOriginalProjectByName("lib_ConvertigoAgentBridge") === null) {
				return null;
			}
			var request = new java.util.HashMap();
			request.put("__project", "lib_ConvertigoAgentBridge");
			request.put("__sequence", "agent_gateway_credential");
			request.put("__context", "lib_AIConnector_agentrunner_" + java.util.UUID.randomUUID().toString());
			request.put("__removeContext", "true");
			request.put("withKey", "true");
			var requester = new com.twinsoft.convertigo.engine.requesters.InternalRequester(request, context.httpServletRequest);
			var document = requester.processRequest();
			var parsed = JSON.parse(String(com.twinsoft.convertigo.engine.util.XMLUtils.XmlToJson(document.getDocumentElement(), true, true,
				com.twinsoft.convertigo.engine.enums.JsonOutput.JsonRoot.docChildNodes)));
			var r = parsed && parsed.response && typeof parsed.response === "object" ? parsed.response : parsed;
			if (!r || r.error) {
				return null;
			}
			return { url: text(r.url), present: String(r.present) === "true", key: text(r.key) };
		} catch (e) {
			return null;
		}
	}

	// { key, source: api_key | symbol | tigo | none, reason (none: nobridge | nokey | gateway) }
	function resolve(options) {
		var key = text(options.apiKey);
		if (key !== "") {
			return { key: key, source: "api_key" };
		}
		key = text(options.symbolKey);
		if (key !== "") {
			return { key: key, source: "symbol" };
		}
		var gateway = tigo();
		if (gateway === null) {
			return { key: "", source: "none", reason: "nobridge" };
		}
		if (!gateway.present || gateway.key === "") {
			return { key: "", source: "none", reason: "nokey" };
		}
		if (!sameGateway(gateway.url, text(options.gatewayUrl) || CONVERTIGO_GATEWAY)) {
			return { key: "", source: "none", reason: "gateway" };
		}
		return { key: gateway.key, source: "tigo" };
	}

	function missingMessage(resolved) {
		var why = resolved.reason === "gateway" ? " (the Tigo gateway of this server is not the gateway of the AgentRunner cluster, lib_AIConnector.agentrunner.gateway_url: its key is not sent there)"
			: (resolved.reason === "nokey" ? " (this server has no Tigo key either)" : "");
		return "api_key is required: the client's LLM API key, a default key in the lib_AIConnector.agentrunner.api_key.secret symbol, or the server's Tigo key (lib_ConvertigoAgentBridge)" + why;
	}

	return { resolve: resolve, missingMessage: missingMessage, CONVERTIGO_GATEWAY: CONVERTIGO_GATEWAY, __setHooks: function(value) { hooks = value || {}; } };
})();
