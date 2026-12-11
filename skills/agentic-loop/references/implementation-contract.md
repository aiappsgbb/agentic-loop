# Cross-component implementation contract

Reference for the `agentic-loop` skill: the small contract that must be frozen before frontend, backend, agent, ingestion, or infrastructure work proceeds in parallel. Copy this table into `./docs/plan.md` or a linked plan artifact and replace every placeholder.

## Contract table

| Contract | Frozen value | Producer / authority | Consumers | Verification |
| --- | --- | --- | --- | --- |
| `azure.yaml` service names | `<frontend>`, `<backend>`, `<agent>`, `<ingestion>` as applicable | Infrastructure | azd hooks, deployment scripts, CI | `azd config list` and manifest review |
| Environment variables | Exact name, type, required/optional status, and default for each variable | Provisioning output or owning service | Every component that reads it | Generated env map matches code/config reads |
| Agent runtime shape | One of `hosted agent with the Copilot harness` (default), `prompt agent with the Copilot harness (preview)`, or `MAF hosted agent`, plus the reason chosen (explicit request, fit, supported region/model, preview acceptance) | `agentic-loop` runtime-selection rule; `./docs/plan.md` | Infrastructure, agent, backend, evals | Deployed agent definition matches the frozen shape; the reason is recorded in the plan |
| Harness discriminator and tool set | Prompt agent: `kind: prompt` + `harness.type: microsoft_copilot_preview`, and the enabled harness tools (`filesystem_read`, `filesystem_write`, `shell`, `web`, `subagents`) in one `microsoft_copilot_toolset_preview` entry; n/a for hosted agents | Infrastructure (`azure.yaml`) | Agent, security review | `azd ai agent show --output json` shows the discriminator and only the tools the spec needs |
| Hosted-agent protocol | Responses API version and OpenAI-compatible `/responses` endpoint | Foundry hosted agent | Backend/client | Contract test invokes deployed endpoint |
| Invocation surface | Hosted agent: the `/responses` endpoint above. Prompt agent: Responses API on the **agent endpoint** with an explicit `conversation` on every request (no `previous_response_id`, `store: false`, `input_audio` or WebSocket) | Foundry agent | Backend/client | Contract test invokes the deployed agent, from a new conversation for prompt agents |
| Responses metadata | Allowed keys and JSON value types; no implementation-specific objects | Backend/client contract | Agent and telemetry | Schema validation |
| Toolbox endpoint | `<project-endpoint>/toolboxes/<name>/versions/<version>/mcp?api-version=v1`; define pinned versus promoted-version behavior | `azd ai toolbox create` / provisioning | Agent MCP bridge (hosted) or the agent's attached `toolboxes` (prompt agent) | MCP initialize and `tools/list` |
| Skill delivery and pinned versions | Hosted agent: skills the agent **downloads** at runtime, following the toolbox/skill `default_version` (promotion takes effect on the next session). Prompt agent: an **immutable skill version** pinned in the agent's `skills` (promotion needs a new agent version) | `azd ai skill` / `azure.yaml` | Agent, evals, release | The evaluated skill version equals the deployed or pinned one |
| MCP tools | Exact tool names, input JSON schemas, output/error shapes | Tool owners | Agent | Schema snapshot and discovery test |
| Model inference | Endpoint, deployment name, model/version/SKU, and token scope (`https://ai.azure.com/.default`); prompt agents use a project deployment in a supported region (project-brokered, no BYOK/BYOM) | Foundry provisioning | Agent framework | Authenticated smoke test |
| Response body | Exact JSON shape, status/error mapping, and streaming behavior | Backend API | Frontend/client | API contract test |
| Citations | Source, section, anchor/chunk id, and claim association | Foundry IQ/toolbox | Agent, backend, frontend | Known-answer citation test |
| Grounding refusal | Exact deterministic refusal text used when no cited evidence supports the answer | Product/API contract | Agent, backend, evals | No-supported-source test |
| Runtime versions | Python, Node, hosted-agent runtime, and latest stable package versions resolved during implementation, including `github-copilot-sdk` for hosted agents only; for prompt agents, `azure-ai-projects>=2.9.0` (SDK path) and the `azd` / `azd ai agent` extension versions (`azd` 1.37.0+, `azure.ai.agents` 1.0.0-beta.22+) | Package index and build manifests | All services and CI | Lockfile/manifests match CI |

For environment variables, add one row per value when that is clearer than a comma-separated list. Record both the producer and every consumer; this catches values that provisioning emits under one name while runtime code expects another.

## Reconciliation before merge

1. Compare every `azure.yaml` service and hook target with the frozen service names.
2. Search code, Bicep outputs, azd hooks, CI, and docs for each environment-variable producer and consumer.
3. Exercise the Responses endpoint with contract-valid metadata and validate response/citation/refusal schemas.
4. Initialize the toolbox endpoint, compare discovered MCP names and schemas with the frozen snapshot, and fail on drift.
5. Confirm model endpoint, deployment name, and token scope agree across provisioning and agent configuration.
6. Compare runtime and package manifests with the resolved version row and run compatibility checks in the generated application.
7. Confirm the runtime shape, harness discriminator, and invocation endpoint agree across the plan, `azure.yaml`, backend client, and tests; never switch an existing agent between shapes silently.
8. Update the contract and all consumers in one change when an intentional interface change is required.
