import { playbooks, type Playbook, type Scenario } from './catalog';
import { PROMPT_AGENT_NODE } from './architecture';
import { recommendWorkshop, formatWorkshopSpecMarkdown, ESSENTIAL_SAFEGUARDS, type WorkshopSpec } from './workshop';

export type AdvisorPath = 'idea' | 'scenario';

export type AdvisorRequirementId =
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
  | 'web-iq'
  | 'agent-optimizer'
  | 'agent-insights'
  | 'human-approval'
  | 'containerized-agent'
  | 'api-backend';

export interface AdvisorRequirement {
  id: AdvisorRequirementId;
  label: string;
  description: string;
  techniques: string[];
  buildSkills: string[];
  deploymentSkills: string[];
  tools: string[];
  architecture: string[];
}

export interface AdvisorPackage {
  path: AdvisorPath;
  intent: string;
  scenario?: Scenario;
  requirements: AdvisorRequirement[];
  playbooks: Playbook[];
  buildSkills: string[];
  deploymentSkills: string[];
  runSkills: string[];
  tools: string[];
  runArchitecture: string[];
  copilotPrompt: string;
  deploymentCommand: 'azd up' | 'az containerapp up' | null;
  workshopSpec?: WorkshopSpec;
}

export const DEFAULT_DEPLOYMENT_SKILLS = [
  'aigbb-azd-compliance',
  'bicep-azd-patterns',
  'containerization',
  'aigbb-azure-security',
  'aigbb-observability',
];

export const ADVISOR_REQUIREMENTS: AdvisorRequirement[] = [
  {
    id: 'evals',
    label: 'Evals',
    description: 'Regression gates, judge metrics, safety checks, and production-learning loops.',
    techniques: ['Observability', 'Predictive Analytics', 'Governance'],
    buildSkills: ['azure-ai-projects-py', 'pydantic-models-py'],
    deploymentSkills: ['aigbb-observability'],
    tools: ['Foundry Evals', 'evaluation datasets', 'judge model scoring'],
    architecture: ['Foundry Evals', 'Application Insights', 'OpenTelemetry traces'],
  },
  {
    id: 'voice',
    label: 'Voice',
    description: 'Real-time speech-to-speech or voice-first interactions.',
    techniques: ['Real-Time Conversations', 'Frontier Models'],
    buildSkills: ['microsoft-foundry', 'copilot-sdk'],
    deploymentSkills: ['containerization', 'aigbb-observability'],
    tools: ['gpt-live-1 speech-to-speech', 'function tools for actions'],
    architecture: ['gpt-live-1 speech-to-speech model', 'Foundry hosted agent', 'WebSocket-capable app host'],
  },
  {
    id: 'private-networking',
    label: 'Private networking',
    description: 'Enterprise network isolation, private endpoints, and controlled egress.',
    techniques: ['Governance'],
    buildSkills: ['aigbb-azure-security'],
    deploymentSkills: ['bicep-azd-patterns', 'aigbb-azd-compliance'],
    tools: ['private endpoints', 'managed identity'],
    architecture: ['VNet integration', 'Private Endpoints', 'Key Vault', 'managed identity'],
  },
  {
    id: 'observability',
    label: 'Tracing',
    description: 'Traces, metrics, structured logs, health checks, and feedback signals.',
    techniques: ['Observability'],
    buildSkills: ['azure-ai-projects-py'],
    deploymentSkills: ['aigbb-observability', 'aigbb-azd-compliance'],
    tools: ['OpenTelemetry instrumentation', 'health endpoints'],
    architecture: ['Application Insights', 'Log Analytics', 'OpenTelemetry'],
  },
  {
    id: 'knowledge-grounding',
    label: 'Knowledge grounding',
    description: 'Ground answers in enterprise content with retrieval, ACLs, and citations.',
    techniques: ['Knowledge Grounding', 'Forms Recognition'],
    buildSkills: ['azure-ai-projects-py', 'agent-framework-azure-ai-py', 'azure-storage-blob-py'],
    deploymentSkills: ['aigbb-azure-security'],
    tools: ['Azure AI Search', 'Foundry indexes', 'Blob-backed corpus'],
    architecture: ['Azure AI Search', 'Foundry project index', 'Azure Blob Storage'],
  },
  {
    id: 'ai-gateway',
    label: 'AI Gateway',
    description: 'Central routing, model governance, rate limits, caching, and policy enforcement.',
    techniques: ['Governance', 'Observability'],
    buildSkills: ['pydantic-models-py'],
    deploymentSkills: ['bicep-azd-patterns', 'aigbb-azure-security', 'aigbb-observability'],
    tools: ['AI Gateway policies', 'token limits', 'semantic cache'],
    architecture: ['Azure API Management as AI Gateway', 'policy-based model routing'],
  },
  {
    id: 'identity-rbac',
    label: 'Identity & RBAC',
    description: 'Use Entra ID, managed identity, and least-privilege role assignments.',
    techniques: ['Governance'],
    buildSkills: ['azure-identity-py', 'aigbb-azure-security'],
    deploymentSkills: ['bicep-azd-patterns', 'aigbb-azure-security'],
    tools: ['DefaultAzureCredential', 'managed identity', 'RBAC assignments'],
    architecture: ['Entra ID', 'User-assigned Managed Identity', 'Key Vault RBAC'],
  },
  {
    id: 'storage',
    label: 'Storage',
    description: 'Store uploaded files, generated artifacts, and grounding corpora.',
    techniques: ['Knowledge Grounding'],
    buildSkills: ['azure-storage-blob-py', 'azure-identity-py'],
    deploymentSkills: ['bicep-azd-patterns'],
    tools: ['BlobServiceClient', 'container lifecycle'],
    architecture: ['Azure Blob Storage', 'managed identity access'],
  },
  {
    id: 'data-persistence',
    label: 'Data persistence',
    description: 'Persist app or agent state only when the workflow needs durable state.',
    techniques: ['Workflow Automation'],
    buildSkills: ['pydantic-models-py', 'fastapi-router-py'],
    deploymentSkills: ['bicep-azd-patterns', 'aigbb-azure-security'],
    tools: ['typed data models', 'CRUD API routes'],
    architecture: ['Cosmos DB when state is required', 'stateless by default'],
  },
  {
    id: 'm365-graph',
    label: 'M365 / Graph',
    description: 'Connect work data, Teams/M365 channels, and Graph-backed workflows.',
    techniques: ['Workflow Automation', 'Knowledge Grounding'],
    buildSkills: ['m365-agents-py', 'mcp-builder'],
    deploymentSkills: ['aigbb-azure-security'],
    tools: ['Microsoft Graph connector', 'M365 Agents SDK'],
    architecture: ['M365 Agents SDK', 'Entra app permissions', 'Work IQ integration'],
  },
  {
    id: 'mcp-tools',
    label: 'MCP tools',
    description: 'Expose external systems through well-designed MCP tools.',
    techniques: ['Workflow Automation', 'Domain-Specific Agents'],
    buildSkills: ['mcp-builder', 'agent-framework-azure-ai-py', 'copilot-sdk'],
    deploymentSkills: ['containerization', 'aigbb-azd-compliance'],
    tools: ['FastMCP server', 'Foundry Tools connection'],
    architecture: ['Azure Container Apps MCP server', 'Foundry registered tool connection'],
  },
  {
    id: 'web-search',
    label: 'Web search',
    description: 'Let the agent retrieve current public information with citations.',
    techniques: ['Knowledge Grounding'],
    buildSkills: ['agent-framework-azure-ai-py', 'azure-ai-projects-py'],
    deploymentSkills: ['aigbb-observability'],
    tools: ['Foundry web search tool'],
    architecture: ['Foundry hosted web search with citation tracing'],
  },
  {
    id: 'web-iq',
    label: 'WebIQ',
    description: 'Current public-web search and grounding through Microsoft Web IQ, with source provenance.',
    techniques: ['Public-web grounding'],
    buildSkills: ['microsoft-foundry'],
    deploymentSkills: [],
    tools: ['Microsoft Web IQ MCP connection'],
    architecture: ['Microsoft Web IQ through the governed Foundry toolbox MCP endpoint'],
  },
  {
    id: 'agent-optimizer',
    label: 'Agent Optimizer',
    description: 'Evaluate a baseline and compare supported configuration candidates before approved application.',
    techniques: ['Evaluations'],
    buildSkills: ['microsoft-foundry'],
    deploymentSkills: [],
    tools: ['Foundry Agent Optimizer'],
    architecture: ['Foundry Agent Optimizer'],
  },
  {
    id: 'agent-insights',
    label: 'Agent Insights',
    description: 'Review evidence-backed findings from Foundry trace analysis; validate preview support.',
    techniques: ['Tracing'],
    buildSkills: ['microsoft-foundry'],
    deploymentSkills: [],
    tools: ['Foundry Agent Insights'],
    architecture: ['Foundry Agent Insights'],
  },
  {
    id: 'human-approval',
    label: 'Human approval',
    description: 'Add approval gates before sensitive tool calls or production actions.',
    techniques: ['Governance', 'Workflow Automation'],
    buildSkills: ['copilot-sdk', 'agent-framework-azure-ai-py'],
    deploymentSkills: ['aigbb-azure-security', 'aigbb-observability'],
    tools: ['approval checkpoints', 'auditable tool calls'],
    architecture: ['policy gate before high-impact tools', 'trace-backed audit trail'],
  },
  {
    id: 'containerized-agent',
    label: 'Containerized custom agent',
    description: 'Run custom agent code as a Foundry hosted container agent.',
    techniques: ['Domain-Specific Agents'],
    buildSkills: ['agents-v2-py', 'hosted-agents-v2-py'],
    deploymentSkills: ['containerization', 'aigbb-azd-compliance', 'bicep-azd-patterns'],
    tools: ['ImageBasedHostedAgentDefinition', 'custom container image'],
    architecture: ['Foundry container-based hosted agent', 'Azure Container Registry'],
  },
  {
    id: 'api-backend',
    label: 'API backend',
    description: 'Expose custom app APIs around the agentic workflow.',
    techniques: ['Workflow Automation'],
    buildSkills: ['fastapi-router-py', 'pydantic-models-py'],
    deploymentSkills: ['containerization', 'aigbb-azd-compliance'],
    tools: ['FastAPI router', 'Pydantic contracts'],
    architecture: ['FastAPI on Azure Container Apps', 'CORS for local and cloud'],
  },
];

const requirementById = new Map(ADVISOR_REQUIREMENTS.map(r => [r.id, r]));

const selectionRequirementMap: Record<string, AdvisorRequirementId[]> = {
  'frontier-models': ['containerized-agent'],
  realtime: ['voice'],
  forms: ['knowledge-grounding', 'storage'],
  knowledge: ['knowledge-grounding'],
  'work-iq': ['m365-graph'],
  'web-iq': ['web-iq'],
  'agent-optimizer': ['agent-optimizer'],
  'agent-insights': ['agent-insights'],
  'container-apps': ['api-backend'],
  toolbox: ['mcp-tools'],
  evals: ['evals'],
  'ai-search': ['knowledge-grounding'],
  'app-insights': ['observability'],
  observability: ['observability'],
  integration: ['mcp-tools', 'api-backend'],
  'ai-gateway': ['ai-gateway'],
  identity: ['identity-rbac'],
  'private-net': ['private-networking'],
  data: ['data-persistence'],
  storage: ['storage'],
  workflow: ['mcp-tools', 'human-approval'],
  domain: ['containerized-agent'],
  'human-in-the-loop': ['human-approval'],
  'knowledge-grounding': ['knowledge-grounding'],
};

const textRequirementHints: Array<[RegExp, AdvisorRequirementId]> = [
  [/\b(eval|quality|regression|test)\b/i, 'evals'],
  [/\b(voice.first|real.time (?:voice|audio|conversations?)|speech.to.speech|barge.in)\b/i, 'voice'],
  [/\b(private|vnet|network|endpoint)\b/i, 'private-networking'],
  [/\b(trace|monitor|observability|telemetry|logging)\b/i, 'observability'],
  [/\b(rag|ground|knowledge|document|citation|search)\b/i, 'knowledge-grounding'],
  [/\b(gateway|quota|rate limit|cache)\b/i, 'ai-gateway'],
  [/\b(identity|rbac|entra|auth|permission)\b/i, 'identity-rbac'],
  [/\b(storage|blob|file|artifact)\b/i, 'storage'],
  [/\b(state|persist|database|cosmos|history)\b/i, 'data-persistence'],
  [/\b(m365|microsoft graph|microsoft teams|teams (?:bot|channel)|outlook|sharepoint)\b/i, 'm365-graph'],
  [/\b(mcp|tool|connector|integration)\b/i, 'mcp-tools'],
  [/\b(web search|current|public web|internet)\b/i, 'web-search'],
  [/\b(approval|human|review|sign[- ]?off)\b/i, 'human-approval'],
  [/\b(container|custom agent|hosted agent)\b/i, 'containerized-agent'],
  [/\b(api|backend|endpoint|fastapi)\b/i, 'api-backend'],
];

export function inferRequirementsFromSelections(ids: string[], text = ''): AdvisorRequirementId[] {
  const inferred = new Set<AdvisorRequirementId>();
  ids.forEach(id => selectionRequirementMap[id]?.forEach(req => inferred.add(req)));
  textRequirementHints.forEach(([pattern, id]) => {
    if (pattern.test(text)) inferred.add(id);
  });
  if (inferred.size === 0) {
    inferred.add('observability');
    inferred.add('identity-rbac');
  }
  return [...inferred];
}

export function requirementsByIds(ids: AdvisorRequirementId[]): AdvisorRequirement[] {
  return unique(ids).map(id => requirementById.get(id)).filter((r): r is AdvisorRequirement => Boolean(r));
}

export function buildAdvisorPackage(args: {
  path: AdvisorPath;
  intent: string;
  requirementIds: AdvisorRequirementId[];
  scenario?: Scenario;
  workshopSpec?: WorkshopSpec;
}): AdvisorPackage {
  const requirements = requirementsByIds(args.requirementIds);
  const promptAgent = Boolean(args.workshopSpec?.buildingBlocks.includes(PROMPT_AGENT_NODE.label));
  const selectedPlaybooks = args.workshopSpec
    ? playbooks.filter(p => args.workshopSpec!.guides.some(g => g.slug === p.slug))
    : recommendWorkshop(args.intent).guides.map(g => g.playbook);
  const buildSkills = unique([
    'foundry-agentic-loop',
    'microsoft-foundry',
    ...(args.workshopSpec ? [] : requirements.flatMap(r => r.buildSkills)),
    ...selectedPlaybooks.flatMap(p => p.buildSkills ?? []),
  ]).filter(s => s !== 'agentic-loop' && !(promptAgent && s === 'copilot-sdk'));
  const deploymentSkills = unique([
    ...DEFAULT_DEPLOYMENT_SKILLS,
    ...requirements.flatMap(r => r.deploymentSkills),
  ]);
  const runSkills = unique([
    ...(args.scenario?.runSkills ?? []),
    ...selectedPlaybooks.flatMap(p => p.runSkills ?? []),
  ]);
  const tools = unique(requirements.flatMap(r => r.tools));
  const runArchitecture = unique(args.workshopSpec?.architecture ?? [
    'Microsoft Foundry Hosted Agents',
    'Foundry Models',
    ...requirements.flatMap(r => r.architecture),
  ]);

  const playbookList = selectedPlaybooks.map(p => `- ${p.name}: ${p.summary}`).join('\n');
  const requirementList = requirements.map(r => `- ${r.label}: ${r.description}`).join('\n');
  const buildSkillList = buildSkills.map(s => `- ${s}`).join('\n');
  const deploymentSkillList = deploymentSkills.map(s => `- ${s}`).join('\n');
  const architectureList = runArchitecture.map(a => `- ${a}`).join('\n');
  const execution = args.workshopSpec?.execution ?? 'agentic-loop';
  const buildPolicy = `## Foundry Agentic Loop build contract\n\n` +
    `Invoke the installed foundry-agentic-loop skill. If the plugin or skill is unavailable, report the blocker. Ask before reinstalling the plugin for missing bundled components; never install extensions from a URL or edit Copilot settings. Tell the user to re-enable disabled extensions in their extension settings and continue in a new session. Without the canvas, continue in Chat; without the workflow, SDD cannot start. Offer Rapid only with user confirmation and an existing Foundry project; do not silently change modes or fall back to /spec2cloud or the legacy agentic-loop policy skill.\n\n` +
    (execution === 'threadlight-pipeline'
      ? `The customer chose Threadlight. Reconcile its prerequisites with this scope and the Foundry guidance; do not start the SDD workflow or replace the selected delivery workflow.\n\n`
      : `Use ${execution === 'agentic-loop-rapid'
        ? `Rapid prototyping in an existing Foundry project. Ask for the project if none is established; never substitute a saved suggestion without approval. Build and verify locally from Chat; deployment is a separate, explicitly approved action${!args.workshopSpec || args.workshopSpec.buildingBlocks.includes('Azure Container Apps') ? ' using az containerapp up' : ' using the confirmed alternative hosting target'}, not the SDD workflow`
        : 'SDD with foundry-agentic-loop-workflow: Specify → Implement → Verify → Deploy. Planning is part of Specify, not a separate Plan phase. Start with an Azure subscription and create the Foundry project through the workflow. Require spec approval and always pause before azd up; portal scope confirmation is not deployment approval'}.\n\n` +
        `Respect any existing AGENTS.md mode lock. Confirm a mode switch before rewriting it, preserve unrelated instructions, and keep Azure target settings only in .azure/deployment-plan.md.\n\n`) +
    `Run the skill-owned read-only RBAC and placement preflight before creating resources. Report all permission gaps together and stop on BLOCKED or ERROR; do not grant permissions to bypass this gate. Confirm billable changes before making them.\n\n` +
    `Freeze the implementation contract before parallel work and prove the minimal agent integration before expanding the app. ` +
    (args.workshopSpec
      ? `Use the selected Agentic Backbone: Microsoft Copilot harness, ${promptAgent
        ? 'a Foundry prompt agent on the managed Copilot harness (preview; kind: prompt with harness.type: microsoft_copilot_preview, invoked through the Responses API on the agent endpoint with a conversation)'
        : 'a Foundry hosted agent with the Responses API'}, and Foundry Models. The selected reference architecture records explicit workshop choices, including linked agent capabilities and App Insights for Tracing, not services inferred from the brief. Do not silently add optional components from the brief or guide examples. ${promptAgent
        ? 'Prompt Agent is selected: use the public microsoft-foundry skill for the managed harness workflow; the maintained guides describe hosted-agent implementations, so adapt them to the prompt agent runtime (skills pinned by immutable version, tools through an attached toolbox, no runtime skill download or in-process OpenTelemetry code) and stop to confirm a hosted agent if a guide or capability requirement is hosted-only. '
        : 'Prompt Agent is not selected: build a hosted agent and do not switch to a managed prompt agent without confirming the scope change. '}${args.workshopSpec.buildingBlocks.includes('Azure Container Apps') ? 'Use the selected Azure Container Apps for frontend/backend hosting, not as a replacement for Foundry agent hosting.' : 'Azure Container Apps is not selected. Do not reintroduce it from plugin defaults or guide examples; confirm alternative frontend/backend hosting and its deployment command before provisioning or deployment.'} If implementation needs an additional component, a different harness or a different agent runtime, explain why and confirm the scope change first. Respect the Foundry model choice: Auto delegates selection to Copilot during the build; never silently substitute an explicit choice. Validate model availability, quota and requested image/speech capabilities, using dedicated models where needed; report blockers or confirm scope changes before deployment. Preserve managed identities and least-privilege RBAC regardless of optional service selections. `
      : `Use Foundry hosted agents with the Responses API, a governed toolbox for tools and skills, Foundry IQ when private knowledge needs grounding, managed identities and least-privilege RBAC, and OpenTelemetry into one Application Insights. Use the Microsoft Copilot harness in a hosted agent for runtime skills, or in a managed prompt agent (preview) only when the brief asks for a no-code runtime and its documented limits fit; use Microsoft Agent Framework for basic agents and explicit workflows. Clarify a workflow that also needs skills. `) +
    `Add complementary services only when the confirmed scope needs them.\n\n` +
    (execution === 'agentic-loop'
      ? `Each SDD phase needs a lead and an independent fresh-context reviewer, evidence-based gates and bounded fix rounds. Pause with evidence when a gate cannot pass; never silently waive it. Preserve flight records in .agentic-loop/runs/ and verified lessons in docs/LOOP.md. Resume journaled work rather than rerunning completed steps.\n\n`
      : `Record verified lessons in docs/LOOP.md and retain scenario, access and failure-path evidence. Do not claim a successful build or deployment from status codes alone.\n\n`);
  const teachingInstructions = `## Learn while building\n\n` +
    (selectedPlaybooks.length
      ? `Use the selected playbooks as teaching material as well as implementation guidance. Explain their context and guided examples so the Solution Engineer can teach the customer what is being built and why.\n\n`
      : `No maintained playbook covers this scope. Explain the customer-specific design and its limitations; do not substitute an unrelated tutorial or claim packaged guidance exists.\n\n`) +
    `During specification and design, connect each chosen platform capability to a confirmed customer requirement and explain the key design decisions. Use curated starting points where they fit, not generic scaffolding or extra capabilities unrelated to the scope.\n\n` +
    `Leave a concise walkthrough of the implemented capability, verification evidence and repeatable build approach. This should help the Solution Engineer lead a first guided workshop and use the customer-specific prompt on later builds without repeating every tutorial step. Preserve scope and permission reviews on every build.\n\n`;

  return {
    path: args.path,
    intent: args.intent.trim(),
    scenario: args.scenario,
    requirements,
    playbooks: selectedPlaybooks,
    buildSkills,
    deploymentSkills,
    runSkills,
    tools,
    runArchitecture,
    deploymentCommand: execution === 'agentic-loop-rapid'
      ? !args.workshopSpec || args.workshopSpec.buildingBlocks.includes('Azure Container Apps') ? 'az containerapp up' : null
      : 'azd up',
    workshopSpec: args.workshopSpec,
    copilotPrompt: args.workshopSpec
      ? (args.workshopSpec.execution === 'threadlight-pipeline'
        ? `Use the threadlight-design skill to design a pilot agent end-to-end from the confirmed specification below.\n\n`
        : `Use the foundry-agentic-loop skill to build the pilot described in the confirmed specification below.\n\n`) +
        buildPolicy +
        `${formatWorkshopSpecMarkdown(args.workshopSpec)}\n\n` +
        `## Maintained guidance to reuse\n\n${selectedPlaybooks.map(p =>
          `- ${p.name} (${p.role}): https://github.com/aiappsgbb/agentic-loop/blob/main/playbooks/${p.slug}/README.md\n` +
          `  Context: ${p.use_when}\n` +
          `  Platform focus: ${[...(p.capabilities ?? []), ...(p.building_blocks ?? [])].map(label => label === 'Knowledge' ? 'Foundry IQ' : label).join('; ') || 'Validate against the confirmed customer scope.'}\n` +
          `  Adaptation: ${p.adaptation}\n  Prerequisites: ${p.prerequisites.join('; ')}\n  Exclusions: ${p.exclusions.join('; ')}`
        ).join('\n') || '- No packaged guidance chosen. Use the approved custom scope, not a random catalog default.'}\n\n` +
        teachingInstructions +
        `Reuse the chosen maintained guidance and preserve covered requirements. Generate only approved gaps. Validate the selected agent capabilities against these constraints. Do not substitute canned examples for the customer brief.\n\n` +
        `Respect the existing repository. Review the specification and implementation contract against this confirmed scope before implementation. Stop for unresolved questions or unsupported requirements, rather than fabricating support.\n\n` +
        `## MVP safeguards\n\n${ESSENTIAL_SAFEGUARDS.map(s => `- ${s}`).join('\n')}\n\n` +
        `Optional development deployment only after explicit scope/permission/model/data readiness review. Use the existing supported build loop; no automatic production rollout. Capture verification evidence and production next steps. A generated or deployed pilot is not production-ready.\n` +
        (args.workshopSpec.execution === 'threadlight-pipeline'
          ? `The customer chose the shipped Threadlight workflow. Reconcile its declared prerequisites and stages with the approved specification before proceeding; do not silently replace it with default execution.\n`
          : '')
      :
      `Use the foundry-agentic-loop skill in SDD mode. Build: ${args.intent.trim()}\n\n` +
      buildPolicy +
      `Respect the existing repository. Produce an azd-deployable package.\n\n` +
      `Path: ${args.path === 'scenario' ? 'Scenario workshop' : 'Customer workshop'}\n` +
      (args.scenario ? `Scenario: ${args.scenario.name} (${args.scenario.industry})\n` : '') +
      `\nRequirements:\n${requirementList || '- Validate customer-specific scope and constraints'}\n\n` +
      `Supporting playbooks:\n${playbookList || '- No packaged coverage; validate a customer-specific approach'}\n\n` +
      teachingInstructions +
      `Build SKILLs to use:\n${buildSkillList}\n\n` +
      `Deployment SKILLs to use:\n${deploymentSkillList}\n\n` +
      `Run architecture recommendations:\n${architectureList}\n\n` +
      `Optional development deployment command: azd up. A pilot requires verification evidence, not a production-readiness claim.`,
  };
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}
