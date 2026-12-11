# Skill catalog

New portal builds use the published [foundry-agentic-loop plugin](https://github.com/github/awesome-copilot/tree/main/plugins/foundry-agentic-loop). Install with `copilot plugin install foundry-agentic-loop@awesome-copilot`, or Customize → Plugins in Copilot App. It bundles the skill, canvas and SDD workflow; do not also install the legacy policy skill for a new build.

The new plugin selects Rapid prototyping in an existing project or SDD (Specify → Implement → Verify → Deploy, with planning inside Specify). It uses the Microsoft Copilot harness (`github-copilot-sdk` package) for hosted agents with runtime skills and Microsoft Agent Framework for basic agents and explicit workflows; clarify workflows that also need skills. `microsoft-foundry` is the platform companion, installed only after approval.

The `agentic-loop` row and remaining legacy guidance are retained for existing five-stage `/spec2cloud` workspaces, not as the new portal prerequisite. For those workspaces, match `./docs/spec.md` against this catalog. The Copilot harness hosted agent remains that legacy policy's default; never change an existing project's mode or framework silently.

Catalog membership is a candidate list, not proof that a skill still exists or is current. Before relying on a row, validate it with `gh skill preview <repository> <skill>`, inspect installed source/version metadata with `gh skill list --json skillName,sourceURL,scope,version,pinned,path`, and run `gh skill update --dry-run`. Refresh approved stale skills through `gh skill update`; do not patch third-party installed copies locally.

| Repository                | Skill                          | Suggest when the spec includes |
| ------------------------- | ------------------------------ | ------------------------------ |
| `github/awesome-copilot`  | `foundry-agentic-loop`         | New portal builds: Rapid or SDD; install the published bundled plugin, not a standalone skill |
| `aiappsgbb/agentic-loop`   | `agentic-loop`                 | Legacy five-stage workspaces only; new builds use `foundry-agentic-loop` |
| `microsoft/azure-skills`  | `microsoft-foundry`            | Microsoft Foundry (always - default for every agentic-loop spec); use its maintained `rbac` sub-skill for Foundry role selection and assignments |
| `microsoft/azure-skills`  | `azure-ai`                     | AI Search, vector/hybrid search, semantic search, Document Intelligence/OCR, Speech/STT/TTS |
| `microsoft/azure-skills`  | `azure-aigateway`              | AI Gateway, API Management for model/tool/agent routing, semantic caching, content safety, token limits, MCP governance |
| `microsoft/azure-skills`  | `appinsights-instrumentation`  | Application Insights SDK setup, telemetry instrumentation, traces, metrics, and app monitoring |
| `microsoft/azure-skills`  | `azure-kusto`                  | KQL analytics, Azure Data Explorer, Log Analytics-style telemetry exploration, time-series analysis |
| `microsoft/azure-skills`  | `azure-storage`                | Blob/File/Data Lake storage for grounding data, uploads, durable artifacts, or document/file landing zones |
| `microsoft/azure-skills`  | `azure-messaging`              | Service Bus, Event Hubs, async business actions, event ingestion, queues, topics, or messaging SDK troubleshooting |
| `microsoft/azure-skills`  | `entra-app-registration`       | Microsoft Graph/OAuth app registration, delegated auth, API permissions, MSAL integration |
| `microsoft/azure-skills`  | `entra-agent-id`               | Entra Agent Identity, agent OAuth, OBO, workload identity federation, cross-tenant agent auth |
| `microsoft/azure-skills`  | `azure-prepare`                | Azure app deployment scaffold, azure.yaml, Bicep/Terraform, Dockerfiles for prepared cloud deployment |
| `microsoft/azure-skills`  | `azure-validate`               | Pre-deployment readiness, Bicep/Terraform validation, RBAC checks, what-if analysis, configuration preflight |
| `microsoft/azure-skills`  | `azure-deploy`                 | Executing an already prepared deployment with azd/Bicep/Terraform and deployment error recovery |
| `github/awesome-copilot`  | `microsoft-agent-framework`    | New plugin: basic agents and explicit workflows; legacy policy: explicit MAF or graph/workflow orchestration. Clarify workflows that also need runtime skills |
| `github/awesome-copilot`  | `copilot-sdk`                  | Copilot harness build skill: hosted agents with the Microsoft Copilot harness (`github-copilot-sdk` package) using runtime skills; legacy policy: default companion. BYOK Foundry models, Foundry Skills API, toolbox MCP and Responses API |
| `github/awesome-copilot`  | `python-mcp-server-generator`  | A Python MCP server (FastMCP, streamable HTTP) |

> **Copilot harness skills default.** Agentic-loop agents are built as a **hosted agent with the Microsoft Copilot harness** (`github-copilot-sdk` package) and exposed through the **Responses API** hosted-agent protocol (BYOK Foundry models) unless MAF is explicitly requested or clearly needed for graph/workflow orchestration. Treat skills as governed artifacts: author each `./skills/<skill-name>/SKILL.md`, then during verify (after `azd provision`) use the **azd Foundry extension** (`azd ai skill create/update/list/show/download`) to create or update the versioned skill on the Foundry project from the local file and attach it to a Foundry **toolbox**. At runtime, the hosted agent **downloads** each governed skill version into a writable temp directory and initializes the `CopilotClient` session with `skill_directories` pointing there; the agent image does not ship a `skills/` folder. Register MCP servers and Foundry IQ grounding as toolbox connections/tools on the **same Foundry toolbox**, promote `default_version`, and resolve the agent's tools and grounding from the governed toolbox MCP endpoint instead of hardcoded URLs or direct Search clients. The full toolbox mechanics live in [`foundry-toolbox.md`](foundry-toolbox.md) and its reference agent [`copilot-sdk-with-toolbox.py`](copilot-sdk-with-toolbox.py), owned by this `agentic-loop` skill.
