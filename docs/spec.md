# Agentic Loop Portal — Specification

> **Last updated:** 2026-10-27

## 1. Summary

**Agentic Loop Portal** is a React + Vite advisory web portal that makes the path from agent pilot to production explicit. Its two customer actions are **Start a technical workshop** and **Show an industry demo**. Production Launchpad and Scenario Advisor support the shared playbook-driven Build + Run flow: collect requirements, recommend SKILLs and tools, select the right Microsoft Foundry/Azure architecture, and produce a GitHub Copilot-led package that can be implemented and deployed with `azd up`.

The portal remains a static client-side experience. Workshop preparation MUST NOT use a local AI companion, Microsoft Copilot harness runtime, model calls or analysis backend. The immediate product goal is to make the decision model, advisor flow, playbook reuse, SKILL source, and deployment hand-off unambiguous.

## 2. Goals & Non-Goals

**Goals**

- Make the two customer actions obvious within seconds: **Start a technical workshop** or **Show an industry demo**.
- Position Production Launchpad and Scenario Advisor as two inputs into the same playbook approach, not as competing implementation models.
- Provide an advisor-type flow where users can tick requirements such as evals, voice, private networking, observability, grounding, identity, AI Gateway, storage, or M365 integration.
- Convert advisor selections into a GitHub Copilot-led build package: recommended SKILLs, tools, run architecture, generated implementation prompt, and deployment guidance ending in `azd up`.
- Source build SKILL recommendations from `aiappsgbb/agentic-loop` at `.github/skills` on `main`.
- Keep Foundry and Azure recommendations grounded in the Build / Run / Scale model: Microsoft Copilot harness + SKILLs for build, Microsoft Foundry agents (hosted agent with the Copilot harness by default; prompt agent as an explicit preview option) + Foundry Models + Azure services for run.
- Preserve the existing Scenarios, Playbooks, Skills catalog, Concepts and Platform surfaces while making their roles clearer.

**Non-Goals**

- No AI inference, Microsoft Copilot harness execution, local companion service or authentication is used for workshop preparation.
- No automatic repository creation, GitHub commit, or live `azd up` execution from the browser.
- No user accounts, payments, persistence, or CMS.
- No custom enterprise private networking deployment is created by the portal; private networking is an advisor requirement that changes recommendations and generated package instructions.
- No replacement of existing playbook content; the advisor should reuse and compose playbooks.

## 3. Users & Scenarios

| Persona | Scenario | Success Criteria |
| --- | --- | --- |
| Technical decision-maker | Wants to understand the right on-ramp without reading all docs. | Can distinguish building a customer pilot from showcasing an existing industry example. |
| Business stakeholder | Wants a proof point before funding build work. | Explores available industry demos through Scenarios. |
| AI engineer | Has a concrete agentic solution idea and wants build guidance. | Uses Production Launchpad, selects requirements, and receives a playbook-backed Copilot package with SKILLs, tools, architecture, and `azd up` deployment path. |
| Industry solution lead | Wants to start from a proven industry pattern. | Uses Scenario Advisor, selects a predefined scenario, customizes requirements, and receives the same package shape as Production Launchpad. |
| Enterprise architect | Needs run architecture recommendations. | Sees why Foundry agents (hosted by default), Foundry Models, AI Gateway, observability, identity, private networking, storage, and M365/Fabric integrations are recommended. |
| Field seller / GBB | Needs repeatable customer motion. | Can show an industry example, then prepare a customer workshop with a package mapping to build SKILLs and deployable Azure/Foundry architecture. |

## 4. Experience Model

### 4.1 Customer actions and supporting advisors

Home and navigation expose `/workshop` for building with a customer and `/scenarios` for showcasing industry examples. The supporting advisor paths retain their existing identifiers:

| Path | Name | User intent | Primary surface | Output |
| --- | --- | --- | --- | --- |
| 2 | **Production Launchpad** | "I have a concrete idea; help me move it from pilot to production." | Home advisor / greenfield flow | Copilot package based on requirements, SKILLs, tools, playbooks, and run architecture. |
| 3 | **Scenario Advisor** | "Start from an existing scenario." | `/scenarios` and `/scenarios/:id` | Same Copilot package shape as Path 2, pre-seeded by scenario metadata and scenario playbooks. |

### 4.2 Retired reference demo

Kratos and its persona builder/import relay are removed. `/kratos`, `/reference/kratos` and nested legacy paths MUST render the standard not-found page, without launching or redirecting to the standalone app. No navigation or homepage CTA may advertise it. Production deployment MUST retire its Front Door routes without deleting standalone apps or identity resources.

### 4.3 Path 2 — Production Launchpad

Production Launchpad is for users with a concrete idea who need to move from idea to pilot to production. It MUST collect a short natural-language idea and requirement selections, then recommend:

- Build SKILLs from `aiappsgbb/agentic-loop/.github/skills`.
- Required tools such as MCP servers, function tools, code interpreter, web search, Azure AI Search, storage, or M365 connectors.
- Run architecture such as Foundry agents (hosted agent by default, optional prompt agent), Foundry Models, AI Gateway, Application Insights / OpenTelemetry, Key Vault, Entra ID, private networking, Azure Container Apps, Azure Storage, or Cosmos DB.
- Playbooks that explain how to implement the selected capabilities.
- A Copilot prompt/package that can drive GHCP implementation and an `azd up` deployment.

### 4.4 Path 3 — Scenario Advisor

Scenario Advisor starts from existing predefined scenarios. It MUST use the same advisor and package model as Production Launchpad, but pre-seed:

- Scenario title, industry, description, tags, and external "Learn more" link.
- Related playbooks derived from scenario tags and `src/data/playbooks.json`.
- Suggested requirements and architecture defaults based on the scenario.

The user MUST be able to adjust requirements before generating the Copilot package.

### 4.5 Shared playbook approach for Paths 2 and 3

Paths 2 and 3 MUST converge after the initial input step. Both produce a package composed from:

1. **Intent** — concrete idea text or selected scenario.
2. **Requirements** — checked capabilities, constraints, and operational needs.
3. **Build plan** — selected SKILLs, tools, and implementation playbooks.
4. **Run plan** — Foundry/Azure architecture recommendations.
5. **Package** — Copilot prompt, file plan, SKILL install list, architecture checklist, and `azd up` guidance.

### 4.6 Scenario vs. playbook contract

Scenarios and playbooks MUST remain distinct:

| Artifact | Meaning | Supports which path? | Role in advisor output |
| --- | --- | --- | --- |
| **Scenario** | A predefined vertical outcome or industry blueprint, such as a customer-support, sales, or operations solution. | Path 3 directly; can also seed a customer workshop. | Pre-seeds intent, industry context, default requirements, related playbooks, and architecture assumptions. |
| **Playbook** | A reusable horizontal implementation technique, such as grounding, evals, voice, governance, or deployment. | Paths 2 and 3. | Explains how to build part of the package and is composed into the generated Copilot prompt. |

A Scenario answers **"what outcome are we building?"** A Playbook answers **"how do we implement a reusable part of it?"**

Paths 2 and 3 MUST use playbooks in the same way:

- **Production Launchpad** selects playbooks from the user's requirement selections and idea text.
- **Scenario Advisor** starts with playbooks implied by the scenario, then adds or removes playbooks based on adjusted requirement ticks.
- Both advisors MUST show selected playbooks as implementation guidance, not as standalone user paths.

Every playbook selected by the advisor MUST declare the existing upstream SKILLs it expects GitHub Copilot to use for:

- **Build** — authoring agent code, tools, APIs, models, schemas, MCP servers, voice flows, grounding, or Copilot harness loops.
- **Deployment** — creating or validating `azd`, Bicep, containerization, security, observability, and compliance assets needed to run the solution.

Deployment SKILLs are part of the playbook contract, not an afterthought. The default deployment SKILL set SHOULD include `aigbb-azd-compliance`, `bicep-azd-patterns`, `containerization`, `aigbb-azure-security`, and `aigbb-observability` whenever the generated package includes Azure deployment guidance.

### 4.7 Client-side customer workshop preparation

This current workshop contract supersedes earlier local-companion and AI-proposal requirements in the historical customer-workshop plan.

- `/workshop`, scenario seeds, guide links and the home workshop entry MUST share the same client-side preparation flow.
- Fresh sessions provide an editable sample brief. Technical requirements use the shared reference architecture map with Microsoft Copilot Harness, Foundry Agent and Foundry Models fixed as required backbone components (the Foundry Agent is a hosted agent unless the optional Prompt Agent building block is selected); the `frontier-models` capability MUST remain selected. Foundry Models MUST offer Auto (default), GPT-6.1 Sol, GPT-6 Luna and Claude Sonnet 5.5. Auto delegates model selection to Copilot during the build, with project availability/quota validation; explicit choices MUST NOT be silently substituted.
- Optional platform/foundation components MUST be directly selectable, with explicit Included/Not included states, separate documentation links, native keyboard controls and a stable layout. Platform columns are Microsoft IQ (Foundry IQ, Work IQ, Fabric IQ, WebIQ), Skills + Tools (Skills, MCP) and Optimize (Tracing, Evaluations, Agent Optimizer, Agent Insights). MCP renames the existing Toolbox component without replacing its governed Foundry toolbox implementation. Tracing renames Observability while retaining its App Insights dependency. Azure Foundation contains AI Gateway, Azure Container Apps, Identity & Access, App Insights and Private Networking, without separate Key Vault, AI Search, Data Persistence or Storage options. Preserve existing selection IDs, legacy playbook labels and draft compatibility.
- Azure Container Apps MUST start selected for frontend/backend hosting in fresh workshop drafts but remain removable, not a required backbone component. Deselection MUST survive navigation, guide inclusion/removal and prompt generation. Copilot MUST confirm alternative app hosting before deployment rather than silently restoring ACA from defaults. Foundry agents (hosted or prompt) remain on Foundry.
- Prompt Agent MUST be an optional, explicit building block (preview, default off) that switches the runtime to a prompt agent with the Microsoft Copilot harness; see FR-027 and section 11.1. It is not a required backbone component, and the backbone's three core components and default optional counts are unchanged.
- WebIQ, Agent Optimizer and Agent Insights MUST be optional explicit selections with matching scope and build-prompt guidance. Validate service access and current supported configuration; preserve source/provenance handling, safe telemetry, test-tool isolation, cost review and approval before scans, optimization runs or applying changes. A selection does not execute a service operation.
- Model capabilities and Agent capabilities remain checkbox selectors below the map. Model capabilities covers image generation, text to speech, speech to text and real-time conversations, not Forms Recognition. Support MUST be validated during the build and may use dedicated image/speech models. Agent capabilities starts with Human-in-the-Loop, followed by Domain-Specific Agents, Knowledge Grounding and Multi-Agent Orchestration; Workflow Automation is not offered.
- Map state MUST use explicit capability/building-block selections, sample/scenario defaults, and requirements of explicitly included playbooks. Suggested playbooks MUST remain unselected until included; matching a guide or editing the brief MUST NOT select components. Playbook requirements MUST use the same capability/building-block catalogue as workshop controls, be selected and locked while required, and name their source playbooks. Removing one playbook MUST retain shared requirements and independent user choices. Derived requirements MUST NOT feed guide recommendation matching. Knowledge Grounding and Foundry IQ MUST share one canonical selection; Domain-Specific Agents and Skills MUST share another. Tracing MUST include and lock App Insights while selected; automatic inclusion MUST NOT become an independent persisted choice. There is no architecture inference, generalized dependency engine or free-form diagram editor.
- The selected backbone, optional components, model choice and agent capabilities MUST appear in scope review and the confirmed Markdown specification/build prompt. Selection changes MUST invalidate existing confirmation. Copilot MUST confirm any needed architecture additions or harness changes rather than silently expanding the selected scope. Essential access and verification safeguards still apply; the map does not provision or certify resources.
- **Prepare workshop** MUST match maintained guides using curated requirement evidence, without network analysis, SDK/CLI processes, model calls or copied credentials.
- **Proposed workshop approach** MUST explain guide fit, reusable implementation material, adaptation, prerequisites and exclusions. Including a guide adopts its declared architecture and capability requirements and adds its reference and skills to the build prompt; it does not implement a capability or deploy an app. Selecting or removing the Threadlight workflow guide MUST keep the workflow selector consistent, and choosing SDD/Rapid MUST remove the conflicting Threadlight guide.
- Voice-first and Real-Time Conversations MUST mean native speech-to-speech with gpt-live-1, not chained STT, reasoning and TTS. Standalone Text to Speech and Speech to Text MUST select their own model candidates without recommending or selecting the full voice-first playbook. The voice-first playbook MUST NOT require standalone TTS/STT capabilities unless independently selected.
- Playbooks MUST retain their educational purpose: context and guided examples help the Solution Engineer understand the topic and teach the customer while building. The proposal MUST expose the selected guide's platform focus, and the prompt hand-off MUST keep the guide accessible without adding mandatory tutorial steps.
- A first workshop SHOULD use the guided playbook to learn the approach. Later workshops SHOULD allow prompt-led reuse without repeating every tutorial step. Generated build instructions MUST explain capability-to-requirement choices and leave a concise, repeatable walkthrough with verification evidence; scope and permission reviews remain required.
- Curated starting points MUST steer toward meaningful capabilities justified by the customer's scope, not generic scaffolding or arbitrary extra features. No-match scopes MUST remain explicit custom approaches, not be redirected to an unrelated educational example.
- Partial/no-match results MUST preserve covered guidance and surface uncovered requirements for manual scope decisions. No-match is not proof of infeasibility. No AI proposal or analysis-unavailable controls are shown.
- Review collects intended users, testable success criteria, and scope notes. Gap/question decisions MUST be explicit before confirmation. Identity, approved sample data, access boundaries, verification evidence and production exclusions remain baseline requirements.
- **Confirm scope & get prompt** MUST confirm the exact current specification and open the hand-off in one action. The hand-off starts with **Prepare your environment**, followed by **Create your project**, then **Your build prompt**; users already set up can select the prompt directly. Any edit invalidates confirmation. Unchanged scope can be reopened with **Open build prompt**.
- The confirmed scope and copied build prompt MUST use Markdown headings, prose and lists rather than JSON. The customer brief appears once under its heading; the workflow command refers to the specification below, and fields identical to the brief refer back to it rather than repeating it. All specification fields and manual decisions MUST remain in the hand-off; internal exact confirmation snapshots do not change.
- **GitHub Copilot App** MUST be the preferred build tool throughout the hand-off. Setup uses **Customize → Plugins** to install `foundry-agentic-loop`; an alternative Copilot CLI plugin-install command may be copied but is never executed by the portal. Project instructions add the local folder or repository in the App, and the build prompt is pasted into App Chat. App setup directions belong in the hand-off UI, not inside the copied prompt.
- Every playbook MUST embed the shared setup from `playbooks/SETUP.md`, with common accounts, permissions, tools, authentication, the published Foundry Agentic Loop plugin and a separate check for the `microsoft-foundry` companion skill. Reuse installed skills rather than installing duplicates. Include two shared setup screenshots and preserve scenario-specific dependencies separately, including Threadlight's additional plugins. Synchronize embedded copies using `node scripts/sync-playbook-setup.mjs`; test equality and image resolution. Link to maintained plugin documentation and resolve skill-source links to upstream `main`, not a pre-merge PR commit. Do not show obsolete publication warnings or require separate installation of bundled build skills, the lean plugin or Cockpit.
- Setup MUST explain **open the agentic loop**, the Start/Build/Explore/Optimize tabs, readiness checks and disabled-extension recovery in a new session. Canvas setup grants no deployment rights or authentication; terminal readiness checks run in the execution environment, including a sandbox.
- The workflow selector MUST distinguish **Rapid** (existing Foundry project, verified local app, separately approved deployment) from **SDD** (subscription, new project, **Specify → Implement → Verify → Deploy**). Planning and the frozen contract belong in Specify, not a fifth phase. Preserve the internal `agentic-loop` execution value for SDD and use `agentic-loop-rapid` for Rapid. Mode changes invalidate scope confirmation and propagate into the copied prompt.
- Build prompts MUST invoke `foundry-agentic-loop` and require read-only RBAC/placement preflight before creating resources, stopping on BLOCKED/ERROR. If a bundled component is missing, Copilot asks before reinstalling the plugin. It never installs extensions from a URL or edits Copilot settings. Re-enable disabled extensions in your extension settings and continue in a new session. Without the canvas, continue in Chat; without the workflow, SDD cannot start. Switching to Rapid requires confirmation and an existing Foundry project. Confirm billable changes. Freeze the implementation contract and prove hosted integration before expanding parallel work. Each SDD phase requires independent fresh-context review, evidence gates and bounded fix rounds, gated spec approval and separate approval before `azd up`. Portal scope confirmation is not deployment approval.
- Respect the root `AGENTS.md` mode lock; switching requires confirmation. Azure settings belong only in `.azure/deployment-plan.md`. Preserve SDD flight records in `.agentic-loop/runs/`, journaled resume and verified lessons in `docs/LOOP.md`. Improve mode proposes measured, approval-required changes and never weakens gates.
- Explain the bundled build skill as distinct from customer-agent run skills. Link to it and the reference architecture; preserve conditional defaults and scope-driven service selection rather than deploying every architecture box. The portal cannot verify or claim external skill invocation.
- Preparation MUST work identically on local Vite and static hosting without a companion, API proxy, Copilot sign-in or Azure access. No workshop-preparation Copilot harness (SDK) package or server is shipped.
- Drafts remain in browser memory, survive navigation and reset on refresh. Preparation MUST NOT transmit customer text to a service or save it in browser storage.
- Build execution is separate: the user copies the Markdown prompt into GitHub Copilot App in their own project. Threadlight remains an explicit alternate delivery workflow and MUST NOT silently become SDD. Existing legacy skill routes remain supported, but new builds MUST NOT fall back to `/spec2cloud` or its policy skill. Skill metadata, playbook build-skill IDs and the reference catalog MUST agree on the new plugin.

## 5. Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-001 | The Home page MUST present the pilot-to-production problem statement and route users to a technical workshop or industry demo. | Must |
| FR-002 | The "What to use when" section MUST describe exactly two customer actions and explain when to use each. | Must |
| FR-003 | Retired reference-demo URLs MUST render the standard not-found page. | Must |
| FR-004 | Navigation and homepage content MUST NOT advertise the retired demo or persona launcher. | Must |
| FR-005 | The Production Launchpad MUST accept freeform idea text before package generation. | Must |
| FR-006 | The Scenario Advisor MUST let users start from a predefined scenario already documented in `src/data/scenarios.json`. | Must |
| FR-007 | Paths 2 and 3 MUST use the same advisor state model, requirement checklist, playbook matching logic, package shape, and deployment hand-off. | Must |
| FR-008 | The advisor checklist MUST include, at minimum: evals, voice, private networking, observability, knowledge grounding, AI Gateway, identity/RBAC, storage, data persistence, M365/Graph integration, MCP tools, web search, and human approval. | Must |
| FR-009 | Requirement selections MUST map to Build SKILL recommendations, Run architecture recommendations, and related playbooks. | Must |
| FR-010 | Build SKILL recommendations MUST be sourced from `https://github.com/aiappsgbb/agentic-loop/tree/main/.github/skills` and represented by the upstream skill names. | Must |
| FR-011 | The advisor MUST distinguish Build SKILLs from Run architecture components. Build SKILLs drive Copilot implementation; Run components describe Foundry/Azure deployment architecture. | Must |
| FR-012 | The generated package MUST include a Copilot-ready prompt that instructs GHCP to build the selected solution using the selected SKILLs and playbooks. | Must |
| FR-013 | The generated package MUST include deployment instructions that end with `azd up` as the canonical local-to-Azure deployment command. | Must |
| FR-014 | The generated package MUST include an architecture recommendation section covering the Foundry agent runtime (hosted agent or prompt agent), Foundry Models, AI Gateway, observability, identity, networking, and storage/data only when selected or implied. | Must |
| FR-015 | Scenario pages MUST preserve the existing Build / Run / Scale playbook view while adding an advisor entry point that pre-fills Path 3. | Must |
| FR-016 | Playbook pages MUST remain reusable technique pages and MUST be linkable from both Production Launchpad and Scenario Advisor outputs. | Must |
| FR-017 | The portal MUST define Scenarios as vertical outcomes and Playbooks as horizontal implementation techniques. Playbooks MUST support Production Launchpad and Scenario Advisor outputs, not appear as a fourth top-level path. | Must |
| FR-018 | Each advisor-selectable playbook MUST declare existing upstream SKILLs for both **Build** and **Deployment** phases. | Must |
| FR-019 | Generated packages MUST list Build SKILLs separately from Deployment SKILLs so users understand which skills create solution code and which skills make it deployable with `azd up`. | Must |
| FR-020 | The Skills catalog MUST identify which entries are upstream build SKILLs, deployment SKILLs, local portal concepts, and run architecture capabilities. | Should |
| FR-021 | The package output MUST be copyable in sections: Copilot prompt, selected SKILLs, selected playbooks, architecture checklist, and deployment command. | Must |
| FR-022 | The advisor MUST be deterministic for the same selections unless the user edits the idea or scenario. | Should |
| FR-023 | All workshop preparation and advisor output MUST be generated client-side from curated mappings in this repo. No companion service, AI analysis endpoint or Microsoft Copilot harness runtime is used for preparation. | Must |
| FR-024 | The Concepts and Platform pages MUST remain the explanatory layer behind advisor recommendations. | Must |
| FR-025 | The sidebar MUST continue to group surfaces by intent: Start here, Build, and Learn. | Must |
| FR-026 | `npm run build` MUST succeed with TypeScript strict mode. | Must |
| FR-027 | The architecture selector SHOULD offer an explicit, optional **Prompt Agent** runtime building block (preview, not selected by default). When selected, the generated prompt MUST instruct the build to create a managed prompt agent with the Microsoft Copilot harness (`kind: prompt`, `harness.type: microsoft_copilot_preview`) instead of hosted-agent code, and drop the `copilot-sdk` build skill. The portal and generated prompt MUST NOT switch the runtime shape silently; choosing or changing it requires an explicit selection and invalidates scope confirmation. | Should |

## 6. Advisor Requirement Mapping

| Requirement tick | Build SKILL candidates from upstream | Run architecture recommendations | Related playbook/theme |
| --- | --- | --- | --- |
| Evals | `azure-ai-projects-py`, `aigbb-observability`, `pydantic-models-py` | Foundry Evals, datasets, regression gates, Application Insights | Evaluation, observability |
| Voice | `microsoft-foundry`, `copilot-sdk` | gpt-live-1 native speech-to-speech, Foundry hosted agent, WebSocket-capable app host | Real-time conversations; not standalone TTS/STT |
| Private networking | `aigbb-azure-security`, `bicep-azd-patterns`, `aigbb-azd-compliance` | VNet integration, private endpoints where applicable, Key Vault, managed identity | Enterprise hardening |
| Observability | `aigbb-observability`, `aigbb-azd-compliance` | OpenTelemetry, Application Insights, Log Analytics, health endpoints | Operate and improve |
| Knowledge grounding | `azure-ai-projects-py`, `agent-framework-azure-ai-py`, `azure-storage-blob-py` | Azure AI Search / Foundry indexes, Blob Storage, Foundry tools | Grounding |
| AI Gateway | `bicep-azd-patterns`, `aigbb-azure-security`, `aigbb-observability` | Azure API Management as AI Gateway, token limits, semantic cache, policies | Governance |
| Identity/RBAC | `azure-identity-py`, `aigbb-azure-security`, `bicep-azd-patterns` | Entra ID, managed identity, RBAC, Key Vault | Secure-by-default |
| Storage | `azure-storage-blob-py`, `azure-identity-py` | Azure Blob Storage with managed identity | Artifacts and files |
| Data persistence | `pydantic-models-py`, `fastapi-router-py`, `azure-identity-py` | Cosmos DB if state is required; otherwise stateless | State management |
| M365/Graph integration | `m365-agents-py`, `mcp-builder`, `aigbb-azure-security` | M365 Agents SDK, Graph connectors, Entra app permissions | Work IQ |
| MCP tools | `mcp-builder`, `agent-framework-azure-ai-py`, `copilot-sdk` | MCP server hosted on Azure Container Apps and registered in Foundry as a Tools connection | Tool integration |
| Web search | `agent-framework-azure-ai-py`, `azure-ai-projects-py` | Foundry web search tool with citations | Research agent |
| Human approval | `copilot-sdk`, `agent-framework-azure-ai-py`, `aigbb-azure-security` | Approval checkpoints, policy gates, auditable tool calls | Governance |
| Containerized custom agent | `agents-v2-py`, `hosted-agents-v2-py`, `containerization`, `aigbb-azd-compliance` | Container-based Foundry hosted agent, Azure Container Registry, `azd` deployment | Custom runtime |
| API backend | `fastapi-router-py`, `pydantic-models-py`, `containerization` | FastAPI on Azure Container Apps | API integration |

## 7. Upstream SKILL Source

Build SKILL recommendations MUST be based on the upstream repository:

```text
https://github.com/aiappsgbb/agentic-loop/tree/main/.github/skills
```

The current upstream SKILL inventory includes:

| SKILL | Role in advisor |
| --- | --- |
| `agent-framework-azure-ai-py` | Build Foundry agents with Microsoft Agent Framework, tools, hosted tools, MCP, threads, streaming. |
| `agents-v2-py` | Build container-based Foundry agents with Azure AI Projects SDK. |
| `aigbb-azd-compliance` | **Deployment SKILL**: validate `azd`, `azure.yaml`, Bicep, Container Apps, and deployment safety. |
| `aigbb-azure-security` | **Build/Deployment SKILL**: enforce managed identity, RBAC, Key Vault, environment variable, and zero-trust patterns. |
| `aigbb-ip-standards` | Validate IP metadata and template publication readiness. |
| `aigbb-observability` | **Deployment SKILL**: add OpenTelemetry, Application Insights, structured logging, metrics, and health checks. |
| `azure-ai-projects-py` | Use Foundry project clients, agents, evals, deployments, datasets, indexes, and connections. |
| `azure-ai-voicelive-py` | Build real-time bidirectional voice experiences. |
| `azure-identity-py` | Use `DefaultAzureCredential`, managed identity, and token-based Azure SDK auth. |
| `azure-storage-blob-py` | Add Blob Storage upload/download/listing patterns. |
| `bicep-azd-patterns` | **Deployment SKILL**: generate AVM-backed Bicep and `azd` infrastructure patterns. |
| `containerization` | **Deployment SKILL**: add Dockerfile and Azure Container Apps container build patterns. |
| `copilot-sdk` | Build Microsoft Copilot harness integrations (Copilot harness build skill; `github-copilot-sdk` package), long tool loops, BYOK, tools, hooks, and MCP integration for hosted agents. |
| `create-playbook-page` | Render playbook README content as guided pages. |
| `fastapi-router-py` | Build FastAPI routers and API endpoints. |
| `hosted-agents-v2-py` | Build container-based Foundry hosted agents. |
| `m365-agents-py` | Build M365 / Teams / Copilot Studio agents. |
| `mcp-builder` | Build high-quality MCP servers and register them as tools. |
| `pydantic-models-py` | Create typed Pydantic request/response/data models. |

If the upstream inventory changes, the portal mapping SHOULD be refreshed before implementation.

## 8. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| Performance | Home and advisor interactions MUST stay responsive on a modern laptop. Package generation is client-side and should complete under 500 ms for curated mappings. |
| Availability | Static hosting only; workshop preparation requires no companion or analysis backend. Availability follows host SLA. |
| Security | No secrets in the client bundle. Advisor output MUST prefer Entra ID, managed identity, RBAC, and Key Vault over API keys. |
| Privacy & Compliance | No workshop data is persisted or transmitted for preparation. Freeform idea text remains in browser memory. Prompt copy and subsequent submission in Copilot are explicit user actions. |
| Accessibility | Path cards, requirement ticks, package sections, and copy buttons MUST be keyboard-accessible and screen-reader labeled. |
| Scalability | Static SPA scales via CDN/edge hosting. Generated packages are text artifacts, not server jobs. |
| Observability | Portal runtime observability is optional; generated Run architectures SHOULD include OpenTelemetry and Application Insights when observability is selected or implied. |
| Responsiveness | Customer action cards and advisor checklists MUST work down to 720 px without horizontal overflow. |

## 9. Architecture Overview

```mermaid
flowchart LR
  User[Visitor] --> Home[Home hero + What to use when]
  Home --> Workshop[Start a technical workshop]
  Workshop --> Advisor
  Home --> Idea[Path 2: Production Launchpad]
  Home --> Scenarios[Path 3: Scenario Advisor]
  Scenarios --> ScenarioData[(src/data/scenarios.json)]
  Idea --> Advisor[Shared advisor engine]
  Scenarios --> Advisor
  Advisor --> Requirements[Requirement checklist]
  Advisor --> Playbooks[(src/data/playbooks.json + playbooks/*/README.md)]
  Advisor --> SkillMap[Upstream SKILL mapping]
  Advisor --> Package[Copilot-led package]
  Package --> Copilot[GHCP prompt + SKILL list]
  Package --> Run[Foundry/Azure architecture]
  Run --> Azd[azd up]
```

Trust boundary: everything runs in the user's browser. The generated package is advisory text until the user copies it into GitHub Copilot / Copilot CLI and runs `azd up` locally.

## 10. Tech Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Language | TypeScript 6 strict | Existing repo convention and type-safe advisor mappings. |
| Frontend | React 19 + Vite 8 | Existing SPA framework. |
| Routing | `react-router-dom` v7 | Existing client-side routes and deep links. |
| Content | JSON + Markdown | Existing scenarios/playbooks model. |
| Styling | CSS variables in `src/styles/app.css` | Existing bespoke visual system. |
| Package hand-off | Copyable GitHub Copilot prompt and `azd up` instructions | Keeps browser static while supporting GHCP-led implementation. |
| Build | `tsc -b && vite build` | Existing production build. |

## 11. Azure / Foundry Run Recommendations

The portal does not provision Azure resources itself. Generated packages SHOULD recommend Azure and Foundry services based on selected requirements:

| Service / Component | Recommend when | Notes |
| --- | --- | --- |
| Microsoft Foundry hosted agents | Any production agentic workflow | Default run target for agents: a hosted agent with the Microsoft Copilot harness. |
| Microsoft Foundry prompt agent with the Copilot harness (preview) | The spec asks for a prompt agent / managed harness, or the Run-side selection rule below fits | Optional managed runtime; Foundry operates the harness, no agent code or container. Selected explicitly via the Prompt Agent building block. |
| Foundry Models | Any model-backed workflow | Use Foundry-hosted models and evaluation hooks. |
| Microsoft Copilot harness | Long tool loops, Copilot-led build orchestration, custom tools | Execution harness for agents (`github-copilot-sdk` package in hosted agents; operated by Foundry in prompt agents). |
| Azure API Management as AI Gateway | AI Gateway, rate limiting, semantic cache, model governance | Centralize policies and model routing. |
| Application Insights + OpenTelemetry | Observability, evals, production readiness | Required for production recommendations. |
| Entra ID + managed identity + RBAC | Any Azure integration | Default security model. |
| Key Vault | Secrets or app configuration | Prefer keyless where possible. |
| Azure Container Apps | Backend APIs, MCP servers, containerized custom agents | Works with `azd` and remote build. |
| Azure AI Search / Foundry indexes | Knowledge grounding | Use with Blob Storage for private data. |
| Azure Blob Storage | File/artifact storage or grounding corpus | Managed identity only. |
| Cosmos DB | Persistent application or agent state | Only when state is required. |
| Private endpoints / VNet integration | Private networking selected | Advisory until implementation plan scopes exact resources. |
| M365 / Graph / Work IQ connectors | M365 integration selected | Requires Entra permissions and governance. |

### 11.1 Agent runtime selection (Microsoft Copilot harness)

The [Microsoft Copilot harness](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/use-tools-skills-copilot-harness) runs in two Foundry agent shapes. Generated packages MUST apply this rule and name the chosen shape:

- **Default: hosted agent with the Copilot harness** (GA runtime, BYOK, runtime Foundry Skills download, toolbox MCP bridge, full in-process OpenTelemetry). Hosted agents download Foundry skill versions at runtime, so promoting `default_version` takes effect on the next session.
- **Prompt agent with the Copilot harness (preview)** — managed, `kind: prompt` + `harness.type: microsoft_copilot_preview`, no agent code, container or hosted-agent protocol — when the spec asks for a prompt agent, a managed harness or "no code, no container", **or** the behavior fits instructions + skills + toolbox/declared tools + harness tools, the project region and model are supported, and preview is acceptable for the pilot. Prompt agents pin an immutable skill version in each agent version, so promoting a skill requires a new agent version. Observability uses Foundry tracing of the managed run instead of in-process OpenTelemetry, still correlated to the app's Application Insights.
- **Stay hosted (or use Microsoft Agent Framework)** when the agent needs custom code, orchestration, middleware or dependencies, a Microsoft Agent Framework graph/workflow, custom protocols or WebSocket/real-time audio, BYOK/BYOM, Foundry Memory, an unsupported region or model, the project-level Responses endpoint, or GA-only production commitments. Voice, multi-agent A2A orchestrators and custom-protocol agents are hosted.
- **Never switch an existing agent between shapes silently.** The harness is chosen when the agent is created; create a new agent and confirm the scope change instead.
## 12. Data Model

No persisted data is required for the portal.

Client-side advisor state:

```ts
type AdvisorPath = 'idea' | 'scenario';

type AdvisorRequirement =
  | 'evals'
  | 'voice'
  | 'private-networking'
  | 'observability'
  | 'knowledge-grounding'
  | 'ai-gateway'
  | 'identity-rbac'
  | 'storage'
  | 'data-persistence'
  | 'm365-graph'
  | 'mcp-tools'
  | 'web-search'
  | 'human-approval'
  | 'containerized-agent'
  | 'api-backend';

type AdvisorPackage = {
  path: AdvisorPath;
  intent: string;
  scenarioId?: string;
  requirements: AdvisorRequirement[];
  buildSkills: string[];
  deploymentSkills: string[];
  tools: string[];
  playbooks: string[];
  runArchitecture: string[];
  copilotPrompt: string;
  deploymentCommand: 'azd up';
};
```

Reference content:

- `src/data/scenarios.json` — predefined scenarios for Path 3.
- `src/data/playbooks.json` — reusable playbooks shared by Paths 2 and 3. Each advisor-selectable playbook SHOULD include or resolve to `buildSkills` and `deploymentSkills` arrays using upstream SKILL names.
- `playbooks/*/README.md` — playbook source content.
- Curated advisor mapping module to be added during implementation.

## 13. Interfaces

- **Public APIs** — none for this iteration.
- **External integrations** — outbound links only:
  - `https://github.com/aiappsgbb/agentic-loop/tree/main/.github/skills`
  - Microsoft Learn / Azure / Foundry documentation links already present in Platform pages.
  - Scenario "Learn more" links declared in `src/data/scenarios.json`.
- **Generated commands**:
  - GitHub Copilot hand-off prompt, copyable from the package output.
  - `azd up` as the canonical deployment command in generated packages.
- **Routes**:
  - `/` — Home with hero and workshop/showcase customer actions.
  - `/workshop` — client-side customer workshop preparation.
  - `/scenarios` — scenario index and Scenario Advisor entry.
  - `/scenarios/:id` — scenario playbook and prefilled Scenario Advisor entry.
  - `/playbooks` and `/playbooks/:slug` — reusable playbook catalog and slide deck.
  - `/skills` — skills catalog with build/run categorization.
  - `/concepts/*` and `/concepts/platform/*` — explanatory concepts and architecture details.

## 14. Open Questions

| # | Question | Owner | Status |
| --- | --- | --- | --- |
| 1 | Should upstream `.github/skills` be fetched dynamically at build time, synced manually into local data, or represented as a curated local mapping with a source link? | Product/Engineering | open |
| 2 | Should generated packages remain text-only, or should the portal create a downloadable ZIP / repo scaffold in a later iteration? | Product | open |
| 3 | Should the advisor include cost/region/SKU recommendations, or leave those for a later `plan` stage? | Architecture | open |
| 4 | Should Kratos personas map one-to-one to scenario personas? | Product | closed: reference integration retired |
| 5 | Should the portal add Application Insights if users interact with advisor flows? | Compliance | open |

> Identity, secrets, and deployment targets live in [.azure/deployment-plan.md](../.azure/deployment-plan.md) when deployment planning is added.
