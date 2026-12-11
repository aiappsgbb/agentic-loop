---
name: agentic-loop
description: Mandatory policy layer for Agentic Loop playbook and /spec2cloud execution. Post-processes the spec produced by specify by applying additional defaults (Foundry hosted agents exposing the Responses API by default, the Microsoft Copilot harness (github-copilot-sdk) + Foundry Skills API as the default agent pattern, an explicit-or-fit-based Foundry prompt agent with the managed Copilot harness (preview) as the no-code alternative, toolbox MCP for tools and grounding, and Microsoft Agent Framework only when explicitly requested or clearly needed for graph/workflow orchestration), selects the right Foundry models / regions / SKUs for the spec, and recommends the companion skills to install.
compatibility: Requires GitHub CLI 2.90+, azd with the Foundry extension, Python 3.11+, network access, and Azure subscription access for live placement checks.
---

# Agentic Loop Skill

## Purpose

Encodes the inner development loop - Specify to Plan to Implement to Verify to Deploy - and the defaults (Foundry, Microsoft Copilot harness + Foundry Skills API, toolbox MCP, azd, Entra + keyless RBAC, OTel, Foundry Evals) that take a pilot from idea to a deployed, observable change in a dev environment, ready for the outer CI/CD loop.

## Invocation contract

For every Agentic Loop playbook or `/spec2cloud` run, invoke this installed skill as the mandatory policy layer. Apply it immediately after `specify` produces `./docs/spec.md` and before `plan` starts. Do not rely on `specify` embedding or transitively referencing these instructions.

Run the [RBAC pre-flight](#rbac-pre-flight) **before step 1** of the run, so a permission gap is reported as one complete list before any resource is created. Because it is owned here, every playbook inherits it with no playbook-specific wiring.

## Defaults to apply (extends the included Spec2Cloud opinionated defaults)

When choices are unspecified, prefer:

- **Agent hosting** - Use Foundry **hosted agents** to implement AI agents. Expose the **Responses API** as the default hosted-agent protocol so clients call an OpenAI-compatible `/responses` endpoint and the platform manages conversation history, streaming, and session lifecycle. Use invocations only when the user explicitly needs that protocol or an existing sample/runtime requires it. Proactively propose an agent-based design even when the user didn't explicitly ask for agents, if the use case involves reasoning over tools, multi-step workflows, data grounding, or external system calls. The managed alternative is a **Foundry prompt agent with the Microsoft Copilot harness (preview)**; pick it only by the [runtime selection rule](#agent-runtime-and-framework-selection) below, never silently.
- **Agent framework** - Default to the **Microsoft Copilot harness** (the `github-copilot-sdk` package) in a hosted agent. It runs BYOK against Microsoft Foundry models over the **Responses API**, consumes Foundry Skills from the Skills API, and bridges the Foundry toolbox MCP endpoint for tools and grounding. Use **Microsoft Agent Framework (MAF)** only when the user explicitly asks for MAF or the task is clearly graph/workflow orchestration. Pick one framework per agent; do not combine them. For a prompt agent with the Copilot harness, Foundry operates the harness: no framework or agent code is built.
- **Skills first** - Treat **Foundry Skills API** skills as the default reusable behavior layer for agentic-loop specs. Author each skill as `./skills/<skill-name>/SKILL.md` in the implement stage, then use the **azd Foundry extension** for skill data-plane management (`azd ai skill create/update/list/show/download`). Add `postprovision` hooks in `azure.yaml` for repeatable create/update from the local `SKILL.md` files; use REST/SDK only for gaps not covered by `azd`. The hosted agent image must not copy this folder; at runtime the Copilot harness agent downloads the governed skill versions from Foundry into a temp directory. A prompt agent instead **pins** an immutable skill version in each agent version through its top-level `skills` list (see [`references/foundry-prompt-agent-copilot-harness.md`](references/foundry-prompt-agent-copilot-harness.md#skills-pinned-not-downloaded)).
- **Tools and grounding through toolbox MCP** - Govern custom MCP servers, Foundry IQ / CognitiveSearch grounding connections, A2A tools, and connectionless tools through Foundry **connections** and a single **toolbox**. Do not hardcode tool URLs, Search clients, or connection secrets in the agent runtime by default.
- **Toolbox** - Bundle the published skills, MCP connections, Foundry IQ grounding connection, and any connectionless tools (e.g. `web_search`, `file_search`) into one governed **toolbox** the agent consumes through a single MCP endpoint. Author `./src/tools.yaml` in the implement stage (see [`references/foundry-toolbox.md`](references/foundry-toolbox.md)), then add a `postprovision` hook in `azure.yaml` - **ordered after the skill and connection hooks**, since it references them by name - that runs `azd ai toolbox create <toolbox-name> --from-file ./src/tools.yaml`. The command writes the runtime endpoint to `TOOLBOX_<NORMALIZED_NAME>_MCP_ENDPOINT`; point the Copilot harness agent's tool discovery at it. A prompt agent attaches the toolbox declaratively (`toolboxes:` on the `azure.ai.agent` service) instead of bridging it in code.
- **Foundry model** - Use `gpt-5.4-mini` as the default Foundry model for general-purpose agent and chat workloads unless the spec clearly requires stronger reasoning, embeddings, image/audio, document AI, or cost routing.
- **Grounded retrieval (Foundry IQ)** - When the agent answers over enterprise/private knowledge, default to one **Foundry IQ** knowledge base exposed through one governed toolbox MCP endpoint (typically a brokered `CognitiveSearch` / Foundry IQ connection). Require citations for supported claims and deterministically refuse when no cited evidence supports the answer. Keep direct Search / Foundry IQ calls confined to provisioning, ingestion, and an explicitly documented diagnostic escape hatch; see [`references/foundry-iq-grounding.md`](references/foundry-iq-grounding.md).
- **Evals** - Use **Foundry Evals** for model and agent quality, safety, and regression gates. Out of scope unless the user explicitly calls for evals; when in scope, wire them in from day one.
- **Guardrails** - Use **Foundry Guardrails** to reduce safety and security risks, so users can engage with AI apps and agents confidently. Adding custom guardrail controls is out of scope unless the user explicitly calls for custom guardrails.
- **Identity & keyless RBAC** - All service-to-service auth uses **managed identities + least-privilege RBAC**; never admin keys, connection strings, or shared secrets on the control/data plane. The generated infra (Bicep, owned by `azure-prepare` / `microsoft-foundry`) **must** create every role assignment in the [Keyless identity & RBAC contract](#keyless-identity--rbac-contract) below. Defer exact role IDs and assignment syntax to the maintained `microsoft-foundry/rbac` sub-skill.
- **Observability** - Agent and app **telemetry is ON by default** with **end-to-end monitoring**: OpenTelemetry traces, logs, and metrics from the **backend, hosted agents, MCP servers, and Foundry models** are exported to **one Application Insights** resource from day one, so a single distributed trace follows a request from the browser through the backend, the agent loop, every tool/MCP call, and each model call (for a prompt agent with the Copilot harness, the agent loop and its tool calls appear through Foundry tracing of the managed run instead of in-process OpenTelemetry). Capture the **full detail** - request data, prompts, completions, and tool arguments/results - by turning on content capture per layer (dev/test by default; gated and redacted in production). The generated infra must provision Application Insights, connect it to the Foundry project, and wire it per the [Observability contract](#observability-contract) below. Defer instrumentation detail to `appinsights-instrumentation`.

### Skills & tools (MCP) lifecycle across the loop

When the spec includes agent skills, MCP-server tools, or Foundry IQ grounding, orchestrate them across the loop stages on a single Foundry **toolbox** (a toolbox version carries skills, tools, and grounding connections). This file orchestrates; the **full Implement→Verify lifecycle** (author skills/MCP servers locally → `azd provision` → create/update skills with `azd ai skill`, register MCP-server tools and grounding connections, attach to a toolbox, download skills to a temp runtime directory, wire the agent, verify discovery) and the toolbox mechanics (`azd ai skill`, `azd ai toolbox create`, the `McpBridge`, the `CopilotClient` agent) live in [`references/foundry-toolbox.md`](references/foundry-toolbox.md#skills--tools-mcp-lifecycle-across-the-loop) and its reference agent [`references/copilot-sdk-with-toolbox.py`](references/copilot-sdk-with-toolbox.py) (the code-based Copilot harness hosted agent; the declarative prompt-agent equivalent is in [`references/foundry-prompt-agent-copilot-harness.md`](references/foundry-prompt-agent-copilot-harness.md)). Defer MCP server authoring to `python-mcp-server-generator`, and MCP/tool routing governance to `azure-aigateway`.

The net effect: **both skills and MCP tools** stay versioned, auditable, and updatable without rebuilding the agent image — re-version on Foundry, promote the toolbox `default_version`, and the hosted agent picks up the change on its next session (a prompt agent pins skill versions, so promotion means deploying a new agent version).

## Greenfield readiness policy

`agentic-loop` owns defaults, decision policy, and generated contracts. It should make future `verify` and `deploy` runs smoother by declaring the right architecture and repository expectations before implementation starts.

### Agent runtime and framework selection

Two decisions, in order: **which Foundry agent shape** runs the Microsoft Copilot harness, then (for hosted agents only) **which framework** is inside it.

**1. Agent shape.** Default to a **hosted agent with the Microsoft Copilot harness** (code-based, GA runtime, BYOK, runtime skill download, toolbox MCP bridge, in-process OpenTelemetry). Choose a **prompt agent with the Copilot harness** (`kind: prompt` + `harness.type: microsoft_copilot_preview`; managed by Foundry, **preview**) only when the spec or workshop selects it explicitly (the **Prompt Agent** architecture building block, or a request for a prompt agent / managed harness / "no code, no container") **or** all of these hold: the behaviour fits instructions + skills + toolbox/declared tools + harness tools, the project region and a reasoning/tool-calling model are supported, and preview is acceptable for the pilot. The full decision table, creation, `azure.yaml`, RBAC deltas and verification checklist are in [`references/foundry-prompt-agent-copilot-harness.md`](references/foundry-prompt-agent-copilot-harness.md).

Stay hosted (or MAF) when the agent needs custom code, orchestration, middleware or dependencies; MAF graph/workflow orchestration; custom protocols or real-time audio/WebSocket (voice); BYOK or BYOM; Foundry Memory; an unsupported region or model; project-level Responses requests; or a GA-only production commitment. Never convert an existing agent between shapes - the harness is fixed at creation - and never switch silently: create a new agent and confirm the scope change. Record the chosen shape and the reason in `./docs/spec.md` or `./docs/plan.md`.

**2. Hosted-agent framework.** **Default to the Microsoft Copilot harness.** Build hosted agents with the Copilot harness (`github-copilot-sdk` package) unless the user explicitly asks for MAF or the task is clearly graph/workflow orchestration. Both framework paths can run BYOK against Foundry models and host on Foundry hosted agents, but the Copilot harness is the default because it consumes Foundry Skills API content and the toolbox MCP endpoint directly. Don't combine frameworks in one agent.

| Agent shape | Build with | Companion skill(s) |
| --- | --- | --- |
| **Default hosted agent** - unspecified framework, tools, grounding, skills, or integrated agent loop | **Microsoft Copilot harness** (`github-copilot-sdk` package) | `copilot-sdk` |
| **Prompt agent with the Copilot harness (preview)** - selected explicitly or by the fit rule above; no agent code | **Foundry-managed Copilot harness** (`azd ai agent init --kind prompt --harness microsoft_copilot_preview`) | `microsoft-foundry` (owns the managed-harness workflow); skip `copilot-sdk` |
| **Graph/workflow orchestration agent** - user explicitly requests MAF, or the design is clearly a graph/workflow orchestrator | **MAF** | `microsoft-agent-framework` |

Install `copilot-sdk` by default for hosted agentic-loop specs; skip it when every agent is a prompt agent with the Copilot harness. Install `microsoft-agent-framework` only for explicit MAF or graph/workflow orchestration. Document in `./docs/spec.md` or `./docs/plan.md` which shape and framework each agent uses (hosted Copilot harness default, prompt agent with the Copilot harness, or MAF with the trigger that justified it).

### Python dependency contract (`requirements.txt`)

When post-processing the spec, declare the **hosted** agent's Python dependencies so the generated `requirements.txt` (or `pyproject.toml`) is complete. A prompt agent with the Copilot harness has no agent code or `requirements.txt`; only the backend and tooling (for example `azure-ai-projects>=2.9.0`, `azure-identity`) declare dependencies. The full conditional package list (auth, framework, hosted-agent runtime, toolbox, skill download, observability) — keyed to the choices already made and matching the reference agent's imports — lives in [`references/foundry-hosted-agent.md`](references/foundry-hosted-agent.md#python-dependency-contract-requirementstxt). Resolve the latest stable compatible releases at implementation time and capture the resolved versions in the generated application's lockfile.

When reviewing or correcting generated Copilot harness code (the `github-copilot-sdk` package), resolve the latest stable release from the official package index and verify its installed API before relying on examples. Include the resolved package version, Python minimum, session-creation shape, prompt-send shape, response/event shape, and lifecycle pattern.

### Greenfield contract to declare

When post-processing a spec, explicitly add or confirm these contracts in the generated requirements/plan:

| Contract | Required guidance |
| --- | --- |
| **azd environment naming** | Suggest a convention-based name and let the user accept or override it. Example: `agentic-loop-weather-dev-eus2` from app name, stage, and region. |
| **Durable azd artifacts** | Keep `.azure/deployment-plan.md` as a durable repo artifact. If `.azure/` is ignored, prefer `.azure/*` plus `!.azure/deployment-plan.md`. |
| **Playbook artifact option** | When the user wants the fastest deploy path, offer a deploy-ready playbook artifact that can be downloaded and deployed without rebuilding from source. |
| **Caller RBAC pre-flight** | State the scopes the run targets (subscription, and any pre-existing resource group / Foundry account / project) so the pre-flight can be evaluated before step 1, and record its verdict. See [RBAC pre-flight](#rbac-pre-flight). |

### Freeze the implementation contract

Before delegating frontend, backend, agent, ingestion, or infrastructure work, create the contract table in [`references/implementation-contract.md`](references/implementation-contract.md) and link it from `./docs/plan.md`. Freeze service names, environment variables, protocols, endpoints, schemas, identity scopes, response/citation/refusal shapes, and resolved runtime/package versions so parallel workers consume one shared interface instead of inventing incompatible values.

Before merging parallel work, run the reconciliation checklist from the same reference against every component. Resolve drift in the contract and its consumers together; do not preserve incompatible aliases merely to make the merge pass.

### Keyless identity & RBAC contract

Every component authenticates with a **managed identity** (user-assigned preferred) and **least-privilege RBAC** - no admin keys, no connection strings on the control/data plane. When post-processing the spec, declare the role assignments so the generated **Bicep creates them as part of provisioning**. The full principal → scope → role matrix (frontend/backend ACR pulls, backend → AI account, the Foundry project MI, hosted-agent runtime MIs for BYOK inference, the agent identity for tools, and telemetry publishers) and its notes live in [`references/rbac-contract.md`](references/rbac-contract.md). Defer exact role GUIDs and `Microsoft.Authorization/roleAssignments` syntax to the `microsoft-foundry/rbac` sub-skill.

#### RBAC pre-flight

Those assignments are created **by** the deployment, so the **caller** needs rights to create the resources *and* to write every row of the matrix. Verify that **before step 1**, never mid-provisioning: an RBAC gap discovered after partial resources exist gets fixed one scope at a time, when the whole set was knowable up front.

Diff the [deployer prerequisites](references/rbac-contract.md#deployer-prerequisites-pre-flight) against the caller's **effective** (inherited and group-derived) assignments at each scope in play - subscription, resource group, Foundry AI account, and Foundry project - and report **every** gap at once as `principal → scope → role`, with a ready-to-run `az role assignment create` block to hand to a subscription owner. Verdicts: `PASS` (one line, silenceable - a fully-permissioned run adds no noise), `BLOCKED` (do not start step 1), `ERROR` (resolve it, don't skip the gate). The loop cannot grant itself permissions, so `BLOCKED` is a stop-and-hand-off, not a repair loop.

> Note that subscription **Owner does not** satisfy `Azure AI Account Owner` or `Azure AI Project Manager` - those carry `dataActions`, which Owner's `*` does not cover. Grant them explicitly.

The full step - scopes, role equivalence, the report contract, and the verdict/exit-code table - is in [`references/rbac-preflight.md`](references/rbac-preflight.md), with the reference check script [`references/check_rbac_preflight.py`](references/check_rbac_preflight.py). It needs only the caller identity and the scopes in play, so it is self-contained enough to be lifted into a shared cross-playbook step. In an azd-driven repo, also wire it as a `preprovision` hook so a bare `azd up` is gated too.

### Observability contract

End-to-end monitoring is **on by default**: every tier - **backend, hosted agents, MCP servers, and Foundry models** - emits OpenTelemetry into **one Application Insights** resource (backed by Log Analytics) so a single distributed trace follows a request across the backend, the agent loop, every tool/MCP call, and each model call. The generated Bicep must provision it, inject `APPLICATIONINSIGHTS_CONNECTION_STRING` into every component (keyless, authenticated by each component's managed identity via **Monitoring Metrics Publisher**), and connect the same resource to the Foundry project so server-side agent/model traces land there too. The **baseline infra, per-tier instrumentation, agent observability (MAF vs Copilot harness vs prompt agent), and content-capture** detail lives in [`references/observability.md`](references/observability.md). Defer SDK/instrumentation wiring to `appinsights-instrumentation`.

When implementing a **Copilot harness hosted agent** (`github-copilot-sdk`), wire in the `configure_otel()` setup from the reference agent [`references/copilot-sdk-with-toolbox.py`](references/copilot-sdk-with-toolbox.py) and call it once at startup (before the client/session is created). It reads `APPLICATIONINSIGHTS_CONNECTION_STRING` and emits conversation-turn spans, MCP tool input/output spans, and a `gen_ai.client.token.usage` token-consumption metric straight to Application Insights (no collector); it is a safe no-op when the connection string is unset (local dev). Pair it with `_copilot_telemetry()` from the same file to capture the Copilot CLI child process's gen_ai spans over OTLP. A **prompt agent with the Copilot harness** has no in-process telemetry to wire: use Foundry tracing of the managed run, keep the backend instrumented and correlated in the same Application Insights resource, and confirm each tool call in the response trace.

### Reference architecture service map

Propose additional Azure services only when the spec needs them — never turn every reference-architecture box into a default resource. The full area → "add when" → service → companion-skill map is in [`references/reference-architecture.md`](references/reference-architecture.md). The default greenfield baseline stays Microsoft Copilot harness + Foundry Skills API + toolbox MCP + Foundry hosted agent + Foundry model (a prompt agent with the Copilot harness replaces the hosted agent only when selected per the runtime selection rule).

## Foundry Models Selector

Select the right Foundry models and candidate regions for the spec. Defaults: model `gpt-5.4-mini`, preferred region `eastus2` (prefer `swedencentral` for EU data residency).

Before persisting `AZURE_LOCATION` or `AI_PROJECT_DEPLOYMENTS`, run the joint placement preflight in [`references/foundry-models.md`](references/foundry-models.md): validate the selected model/version/SKU/capacity, Azure AI Search SKU, hosted-agent availability, and required preview features in the target subscription as one placement decision. Rank fallback regions only when they satisfy the complete resource set. Record both preferred and deployed locations in `./.azure/deployment-plan.md`; when they differ, immediately reconcile `./docs/spec.md` and `./docs/plan.md`.

For model deployment, provisioning, quota, and RBAC details, invoke or recommend `microsoft-foundry`.

## Install suggested skills

Match the current `./docs/spec.md` against the [skill catalog](references/build-skills-catalog.md) and suggest installing every skill whose trigger appears in the spec. `microsoft-foundry` and `copilot-sdk` are the defaults for every hosted agentic-loop spec (`microsoft-foundry` alone covers an all-prompt-agent spec, because it owns the managed-harness workflow); install `microsoft-agent-framework` only for explicit MAF or graph/workflow orchestration. The **Copilot harness skills default** (author each `./skills/<skill-name>/SKILL.md`, manage Foundry skill versions with `azd ai skill`, attach to a toolbox, download into a temp runtime directory) is owned by this skill — see [`references/foundry-toolbox.md`](references/foundry-toolbox.md); the prompt-agent variant (pin the version in `skills`) is in [`references/foundry-prompt-agent-copilot-harness.md`](references/foundry-prompt-agent-copilot-harness.md).

Before installing, run a lightweight preflight:

```bash
gh --version
gh skill list --json skillName,sourceURL,scope,version,pinned,path
gh skill update --dry-run
```

Require GitHub CLI `v2.90.0+`; upgrade if older. Use `gh skill` as the canonical command (not the Copilot CLI plugin command `copilot plugin install ...`). `gh skill list` proves installation, not freshness: use its source URL/version metadata plus `gh skill update --dry-run` to compare the installed tree SHA with upstream before relying on examples.

### Propose and install

1. Run the preflight and record each matching skill's installed path, source URL, version/tree SHA, pin state, and update status.
2. Validate every catalog candidate against the target repository with `gh skill preview <repository> <skill>` before suggesting it. If discovery shows the capability moved into a maintained parent/sub-skill, use that maintained path instead of the stale standalone name.
3. List each matching skill with the spec evidence that triggered it and mark it **missing**, **current**, **update available**, or **pinned**.
4. For missing skills, ask the user to **approve**, **modify**, or **reject**, and to pick **automatic** or **manual** install. When running unattended, default to approve + automatic.
5. Install only missing skills:

   ```bash
   gh skill install <repository> <skill> --agent github-copilot --scope project
   ```

6. Refresh approved, unpinned stale skills with `gh skill update <skill>` before using their examples. Respect pins unless the user approves `--unpin`.
7. For manual installs, point the user at the repository's install instructions and move on.

In a read-only preflight, report the exact proposed `gh skill update <skill>` command and approval requirement, but do not execute it. Do not patch third-party project-installed skills locally to repair stale or incompatible examples. Draft an upstream issue or PR instead. When upstream guidance conflicts with the resolved latest package API, treat it as an upstream documentation defect and use the installed package source as authoritative.

### Reuse named run skills

When the prompt **explicitly names** a run-phase skill, reuse it instead of generating a new one. Match the named skill against the [run skills catalog](references/run-skills-catalog.md): if it is listed, install/download the existing skill into `./skills/<skill-name>/` as the repo authoring artifact rather than authoring a fresh `SKILL.md`, then create/update the versioned skill on the Foundry project with `azd ai skill` and attach it to the agent's toolbox. The hosted agent still downloads the governed skill version into temp at runtime (the Copilot harness skills default — see [`references/foundry-toolbox.md`](references/foundry-toolbox.md)); a prompt agent with the Copilot harness pins that immutable version in its `skills` list instead (see [`references/foundry-prompt-agent-copilot-harness.md`](references/foundry-prompt-agent-copilot-harness.md)). Only author a brand-new skill when the named skill is **not** in the catalog.
