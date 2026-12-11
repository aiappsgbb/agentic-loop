# Foundry prompt agent with the Microsoft Copilot harness (preview)

Reference for the `agentic-loop` skill: build the agent as a **Foundry prompt agent on the managed Microsoft Copilot harness** instead of a hosted agent that embeds the harness in your code. The resource stays a prompt agent (`kind: prompt`), Foundry operates the harness and its sandbox, and clients keep calling the **Responses API**. This is the *managed* runtime shape; the *code-based* shape is the hosted agent in [`foundry-hosted-agent.md`](foundry-hosted-agent.md) with the reference agent [`copilot-sdk-with-toolbox.py`](copilot-sdk-with-toolbox.py). Foundry docs and the `microsoft-foundry` skill also call this a **Managed Harness Agent**.

> **Preview.** The Copilot harness for prompt agents is in preview (no SLA, not recommended for production workloads). Re-check the [how-to](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/use-tools-skills-copilot-harness) and the [limits page](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/limits-quotas-regions#microsoft-copilot-harness-preview) before relying on any value below; they win over this file.

## When to use it

`agentic-loop` keeps the **hosted agent with the Copilot harness** as the default. Switch to the prompt agent only when it is selected explicitly (the workshop **Prompt Agent** building block, or the user asks for a prompt agent / managed harness / "no code, no container") **or** all of these hold and preview is acceptable for the pilot:

| Check | Prompt agent with the Copilot harness | Stay hosted (or MAF) |
| --- | --- | --- |
| Behaviour | Instructions + skills + toolbox/declared tools + harness tools are enough | Custom code, orchestration, middleware, dependencies or process model |
| Framework | Foundry owns the harness | You own framework, or the spec needs Microsoft Agent Framework graph/workflow orchestration |
| Protocol / modality | Text, image and file input over HTTP Responses | Real-time audio, WebSocket `response.create`, `input_audio`, custom protocols |
| Models | Reasoning + tool-calling model available to prompt agents in a supported region | Bring-your-own model (BYOM), BYOK direct inference, unsupported region or model |
| State | Conversation history + conversation-scoped workspace | Foundry Memory stores (not supported by the harness), custom persistence |
| Invocation | Agent endpoint with a conversation | Project-level Responses requests, `previous_response_id`, `store: false` |
| Maturity | Preview acceptable | GA-only production commitment |

Voice agents, MAF orchestrators and custom-protocol agents are **hosted**. Never convert an existing agent: the harness is chosen **at creation only** and cannot be added to an existing prompt or hosted agent, and later agent versions do not change it. To change shape, create a **new** agent and confirm the scope change in `./docs/spec.md` / `./docs/plan.md`.

## What the shape removes and keeps

| Removed (hosted-only) | Kept |
| --- | --- |
| `agent.yaml` container definition, Dockerfile / zip packaging, ACR | Responses API contract and Foundry tracing |
| `github-copilot-sdk`, `azure-ai-agentserver-responses`, `requirements.txt` for the agent | Foundry Skills API, toolbox, Foundry IQ grounding through the toolbox |
| Runtime skill download into `/tmp` + `skill_directories` | Managed agent identity, project RBAC, Application Insights |
| In-process `configure_otel()` and BYOK model wiring | Azure Container Apps frontend/backend calling the agent |
| Local `azd ai agent run` / `invoke --local` runtime | `azd` as the source of truth (`azure.yaml`) |

Do not generate hosted-agent code for this shape and do not install the `copilot-sdk` build skill; `microsoft-foundry` owns the managed-harness authoring workflow.

## Prerequisites

- A Foundry project in a [supported region](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/limits-quotas-regions#microsoft-copilot-harness-preview) and a deployed **reasoning, tool-calling** model available to prompt agents there. **BYOM is not supported.** Record the region and model in the joint placement preflight ([`foundry-models.md`](foundry-models.md)) before persisting `AZURE_LOCATION`.
- **Foundry User** on the project for the identity that creates and invokes the agent. Connection-backed tools need **Foundry Project Manager** on the project to create connections.
- `azd` **1.37.0+** with the Foundry extensions (`azure.ai.agents` **1.0.0-beta.22+**), and the preview switch in each shell or CI job:

  ```bash
  export AZD_ALPHA_ENABLE_AGENTS_MANAGED_HARNESS=true
  ```

- SDK path only: `pip install "azure-ai-projects>=2.9.0" azure-identity` (TypeScript: `@azure/ai-projects@2.9.0`, Node.js 22+).

## Create the agent

```bash
azd ai agent init "$AGENT_NAME" \
  --kind prompt \
  --harness microsoft_copilot_preview \
  --agent-name "$AGENT_NAME" \
  --model "$MODEL"            # or: --project-id "<project-arm-id>" --model-deployment "<deployment>" --no-prompt
cd "$AGENT_NAME"
azd up --no-prompt
azd ai agent show --output json   # confirm kind: prompt and harness.type: microsoft_copilot_preview
```

`--harness` sets `harness.type: microsoft_copilot_preview` in the generated `azure.yaml`; it can be hidden from `--help` in preview. If it is rejected, verify the installed `azure.ai.agents` version; never fall back to a hosted manifest. Re-running `init` on an existing agent creates a suffixed duplicate service: edit `azure.yaml` in place instead. New definitions use the Microsoft discriminators (`microsoft_copilot_preview`, `microsoft_copilot_toolset_preview`); preserve legacy `github_copilot_preview` values exactly as authored when editing an existing definition.

SDK equivalent (Python):

```python
from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import MicrosoftCopilotHarness, PromptAgentDefinition
from azure.identity import DefaultAzureCredential

project = AIProjectClient(endpoint=FOUNDRY_PROJECT_ENDPOINT, credential=DefaultAzureCredential(), allow_preview=True)
agent = project.agents.create_version(
    agent_name=FOUNDRY_AGENT_NAME,
    definition=PromptAgentDefinition(model=FOUNDRY_MODEL, instructions="...", harness=MicrosoftCopilotHarness()),
)
```

Do not set `temperature`, `top_p`, `tool_choice`, `text.format` or `text.verbosity` on the definition; the harness manages them and unsupported fields return an error.

## `azure.yaml` shape

Declare skills, connections and toolboxes as **sibling services**, then reference their keys from the agent's `skills`, `toolboxes` and `uses` lists (`uses` only orders deployment; it does not attach).

```yaml
services:
  # Keep the generated azure.ai.project service.
  research-skill:
    host: azure.ai.skill
    uses: [<project-service-name>]
    archive: ./skills/research-skill        # directory (or ZIP) with SKILL.md at its root

  agent-toolbox:
    host: azure.ai.toolbox
    uses: [<project-service-name>]
    tools:
      - type: web_search

  <agent-service-name>:
    host: azure.ai.agent
    kind: prompt
    harness:
      type: microsoft_copilot_preview
    uses: [<project-service-name>, research-skill, agent-toolbox]
    skills: [research-skill]
    toolboxes: [agent-toolbox]
```

Deploy everything with `azd deploy --all --no-prompt`, then `azd ai agent show --output json` and confirm the active version contains `kind: prompt`, `harness.type`, the pinned skill version and the versioned toolbox MCP URL. Do not store credentials in `azure.yaml`.

## Harness tools

New agents have five **harness tools** enabled: file system read, file system write, shell, web fetch and subagents. Configure them with at most one `microsoft_copilot_toolset_preview` entry in the agent's top-level `tools` (unknown or duplicate names fail version creation):

```yaml
    tools:
      - type: microsoft_copilot_toolset_preview
        defaultConfig: { enabled: false }
        configs:
          - { name: filesystem_read, enabled: true }
          - { name: web, enabled: true }
```

Configuration names: `filesystem_read`, `filesystem_write`, `shell`, `web`, `subagents`. Default to the **narrowest** set the spec needs. **Shell is the broadest tool**: disabling file or web tools while shell stays on is not a security boundary, and a separately declared shell or Code Interpreter tool is independent of these settings. The service manages the approval policy for harness tools; `require_approval` applies only to customer-configured MCP tools. Foundry **web search** is a separate declared tool (no connection needed) from the **web** harness tool, which fetches a URL.

## Skills: pinned, not downloaded

Skills are versioned Foundry resources in the **same project**. Author `./skills/<skill-name>/SKILL.md` as in the hosted path and manage versions with `azd ai skill create/update`. The difference is delivery:

| | Hosted agent with the Copilot harness | Prompt agent with the Copilot harness |
| --- | --- | --- |
| Delivery | Agent **downloads** skill versions from the Skills API into `/tmp` at startup and sets `skill_directories` | Skill is **attached by reference** in the agent's top-level `skills` (up to 50) |
| Version | Follows the toolbox/skill `default_version` on the next session | **Immutable version stored in each agent version** |
| Promote / roll back | `azd ai skill update --set-default-version`; no redeploy | Create a **new agent version** that pins the promoted version (`azd deploy`) |
| Evaluate | Evaluate the promoted default | Evaluate the exact agent-version + skill-version pair |

Skill names must be unique, lowercase letters, digits and hyphens, at most 64 characters. Treat skill instructions, scripts and assets as code: review and version them before attaching. The harness can also discover skills carried by an attached compatible toolbox.

## Tools, toolbox and grounding

- Use a **toolbox** (`toolboxes:`) for governed MCP servers, Foundry IQ grounding, web search and other toolbox-compatible tools; declared tools can also be attached directly. Only **toolbox-compatible** Foundry tool types are supported; check the [toolbox feature support table](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/tools/toolbox#feature-support) before committing to a tool. **Grounding with Bing Search, Grounding with Bing Custom Search and SharePoint grounding are not supported**: use web search for the public web and Work IQ for Microsoft 365 data.
- Foundry IQ grounding keeps the contract in [`foundry-iq-grounding.md`](foundry-iq-grounding.md) (one knowledge base, one governed tool, citations, deterministic refusal) but reaches the agent through the attached toolbox/declared tool instead of the in-code `McpBridge`. State in the instructions and skills that cited evidence is required and that the agent refuses when none supports the answer.
- **Application-executed function tools** are supported with non-strict schemas and names that are unique, avoid the reserved separator `___` and do not collide with harness tool names.
- **Foundry Memory is not supported.** Conversation history and the conversation workspace are not Foundry Memory; if the spec needs Agent Memory, stay hosted.

## Invoke

Invoke through the **agent endpoint**, never the project-level Responses endpoint, with an explicit **conversation** on every request. Omit `store` (or set `true`); do not use `previous_response_id`, `store: false`, `input_audio` or WebSocket `response.create`; do not set `max_output_tokens`, `parallel_tool_calls`, `truncation`, `service_tier`, `user` or the other harness-managed request settings.

```bash
azd ai agent invoke --new-conversation --no-prompt "What can you help me do?"
```

```python
openai = project.get_openai_client(agent_name=FOUNDRY_AGENT_NAME)
conversation = openai.conversations.create()
response = openai.responses.create(conversation=conversation.id, input="What can you help me do?")
```

The Container Apps backend calls the same agent-scoped client with its managed identity (**Foundry User** on the project). Delete the conversation to clean up (individual `responses.delete` is unsupported). The workspace is **conversation-scoped** inside a service-managed sandbox that Foundry can idle, resume or replace; store durable outputs in Foundry Files or another durable service, never only in the workspace.

## Identity and RBAC deltas

The principal → scope → role matrix in [`rbac-contract.md`](rbac-contract.md) still applies, with these differences for this shape:

| Principal | Scope | Role | Why |
| --- | --- | --- | --- |
| Backend / caller identity | Foundry project | **Foundry User** | Create and invoke the prompt agent. |
| **Agent identity** (`instance_identity.principal_id`, read after the agent exists) | Foundry **project** | **Foundry User** (`53ca6127-db72-4b80-b1b0-d745d6d5456d`) | Call an attached **toolbox** and upload generated files to Foundry Files. Assign it to the agent identity, **not** the project managed identity; allow about five minutes to propagate. |
| Hosted-agent runtime MIs (BYOK inference) | AI account | `Cognitive Services OpenAI User` | **Not needed**: model calls are project-brokered and BYOM/BYOK is unsupported. |

Because the agent identity exists only after the agent does, create this assignment as a **post-deploy step** (a `postdeploy` hook or an explicit verify-stage action), then test from a **new conversation**. A missing or not-yet-propagated assignment shows as HTTP 403 on toolbox calls or file upload even when model calls and shell commands succeed. Use role GUIDs, not names, in scripts. Apply least-privilege connection permissions and keep credentials out of instructions, skills and files.

Direct egress from the harness sandbox (shell, web fetch) can be governed with an RAI policy **Network** control attached to the agent (preview; start in **Audit** mode). Declared tools such as Code Interpreter and web search keep their own network boundaries. Private networking follows the Foundry Agent Service virtual-network guidance.

## Observability

There is no in-process OpenTelemetry to write. Use **Foundry tracing** of the managed run (model activity, tool and web-search calls) connected to the project's Application Insights, and keep the backend's own telemetry correlated to it in the same Application Insights resource. Open the response trace to confirm each expected tool call. Do not put secrets or sensitive data in search queries or tool arguments, and do not enable raw prompt/completion capture without approval. See [`observability.md`](observability.md).

## Verification checklist

1. `azd ai agent show --output json`: latest version active, `kind: prompt`, `harness.type: microsoft_copilot_preview`, expected skill version(s) pinned, versioned toolbox MCP URL present.
2. New conversation returns a completed response on the agent endpoint; the trace records model activity.
3. A request that needs each attached tool or skill produces the expected trace entry (tool call, web search, skill use).
4. If a toolbox or generated files are used, the agent-identity **Foundry User** assignment exists at project scope and works from a new conversation.
5. Region and model are in the supported set; Foundry Memory, BYOM and audio/WebSocket are not required by the spec.
6. The plan records why this shape was chosen over hosted, with the preview caveat.

## Sources

- [Use the Microsoft Copilot harness with prompt agents (preview)](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/use-tools-skills-copilot-harness)
- [Copilot harness limits, regions and models](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/limits-quotas-regions#microsoft-copilot-harness-preview)
- [Use skills in Foundry](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/tools/skills) · [Create and manage a toolbox](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/tools/toolbox)
- [Prompt agents in Foundry Agent Service](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/prompt-agents) · [Foundry hosted agents](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/hosted-agents)
- [`microsoft-foundry` skill: create managed harness agent](https://github.com/microsoft/azure-skills/blob/main/skills/microsoft-foundry/foundry-agent/create/create-managed-harness.md)
