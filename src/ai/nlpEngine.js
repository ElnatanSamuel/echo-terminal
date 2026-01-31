import { callJsonModel } from "./geminiClient.js";
import { summarizeStaticSafety } from "./safety.js";

function buildIntentPrompt(userInput, context) {
  return `You are an AI assistant that turns natural language into a structured plan.\n\nUser request:\n"${userInput}"\n\nOperating system: ${
    context.os || "unknown"
  }\nShell: ${
    context.shell || "unknown"
  }\n\nReturn a JSON object ONLY, no extra text.\n\nGoals:\n- Infer the main intent (high level).\n- Break it into ordered tasks.\n- For each task, decide if it should run a shell command, use web search, or just respond in natural language.\n\nJSON shape:\n{\n  "intent": {\n    "label": "string",\n    "description": "string"\n  },\n  "tasks": [\n    {\n      "id": "t1",\n      "description": "string",\n      "type": "shell_command" | "web_search" | "explanation",\n      "estimatedRisk": "low" | "medium" | "high",\n      "needsWebSearch": boolean\n    }\n  ],\n  "overallPlan": "string",\n  "confidence": 0.0-1.0\n}`;
}

function buildCommandPrompt(userInput, plan, context) {
  const planJson = JSON.stringify(plan, null, 2);
  return `You generate SAFE terminal commands from a high-level plan.\n\nUser request:\n"${userInput}"\n\nOperating system: ${
    context.os || "unknown"
  }\nShell: ${
    context.shell || "unknown"
  }\n\nPlan (from previous step, JSON):\n${planJson}\n\nFor each task with type "shell_command", propose one or more shell commands.\n\nRules:\n- Prefer non-destructive, idempotent commands.\n- NEVER use commands that delete user data, reformat disks, or modify system config (e.g., "rm -rf /", "dd", "diskutil eraseDisk").\n- For multi-step flows, keep commands short and composable.\n- Assume working directory is the user's home unless specified.\n\nRespond ONLY with JSON:\n{\n  "tasks": [\n    {\n      "id": "t1",\n      "description": "string",\n      "shellCommands": ["command 1", "command 2"],\n      "requiresElevatedPrivileges": boolean,\n      "notes": "string"\n    }\n  ]\n}`;
}

function buildSearchPrompt(userInput, plan, context) {
  const planJson = JSON.stringify(plan, null, 2);
  return `You decide what web searches are needed to complete the user's request.\n\nUser request:\n"${userInput}"\n\nCurrent plan JSON:\n${planJson}\n\nIf some tasks require external information (docs, examples), create focused web search queries.\n\nReturn ONLY this JSON:\n{\n  "searchNeeded": boolean,\n  "queries": [\n    {\n      "taskId": "t2",\n      "query": "exact query string",\n      "reason": "why this search helps"\n    }\n  ]\n}`;
}

function buildSafetyPrompt(userInput, commandsSubset, context) {
  const commandsJson = JSON.stringify(commandsSubset, null, 2);
  return `You are a security reviewer for shell commands.\n\nUser request:\n"${userInput}"\n\nOperating system: ${
    context.os || "unknown"
  }\nShell: ${
    context.shell || "unknown"
  }\n\nPlanned tasks with commands:\n${commandsJson}\n\nFor each command, classify safety.\nA command is DANGEROUS if it deletes or overwrites files/directories, modifies system config, installs/uninstalls packages, sends data to remote servers, or requires sudo.\n\nReturn ONLY this JSON:\n{\n  "tasks": [\n    {\n      "id": "t1",\n      "command": "exact string",\n      "safe": boolean,\n      "riskLevel": "low" | "medium" | "high",\n      "reasons": "string",\n      "suggestedAlternative": "string | null"\n    }\n  ],\n  "overallSafe": boolean\n}`;
}

export async function analyzeIntent(userInput, context = {}) {
  const prompt = buildIntentPrompt(userInput, context);
  return callJsonModel(prompt);
}

export async function generateCommands(userInput, plan, context = {}) {
  const prompt = buildCommandPrompt(userInput, plan, context);
  const result = await callJsonModel(prompt);

  const byId = new Map(result.tasks.map((t) => [t.id, t]));

  const mergedTasks = (plan.tasks || []).map((task) => {
    const extra = byId.get(task.id);
    if (!extra) return task;
    return {
      ...task,
      shellCommands: extra.shellCommands || [],
      requiresElevatedPrivileges: !!extra.requiresElevatedPrivileges,
      notes: extra.notes || "",
    };
  });

  return { ...plan, tasks: mergedTasks };
}

export async function analyzeSearchNeeds(userInput, plan, context = {}) {
  const prompt = buildSearchPrompt(userInput, plan, context);
  return callJsonModel(prompt);
}

export async function validateSafety(userInput, plan, context = {}) {
  const shellTasks = (plan.tasks || []).filter(
    (t) => t.type === "shell_command" && Array.isArray(t.shellCommands)
  );

  // Static safety first
  for (const task of shellTasks) {
    task.staticSafety = summarizeStaticSafety(task.shellCommands);
  }

  const subset = {
    tasks: shellTasks.map((t) => ({
      id: t.id,
      description: t.description,
      shellCommands: t.shellCommands,
    })),
  };

  const prompt = buildSafetyPrompt(userInput, subset, context);
  const safety = await callJsonModel(prompt);

  const safetyMap = new Map(
    safety.tasks
      .map((t) => `${t.id}::${t.command}`)
      .map((key, i) => [key, safety.tasks[i]])
  );

  for (const task of shellTasks) {
    task.safety = {
      commands: task.shellCommands.map((cmd, index) => {
        const staticInfo = task.staticSafety[index];
        const key = `${task.id}::${cmd}`;
        const modelInfo = safetyMap.get(key);
        return {
          command: cmd,
          staticSafe: staticInfo?.staticSafe ?? true,
          reason: staticInfo?.reason || "",
          modelSafe: modelInfo?.safe ?? true,
          riskLevel: modelInfo?.riskLevel || "low",
          modelReasons: modelInfo?.reasons || "",
          suggestedAlternative: modelInfo?.suggestedAlternative || null,
        };
      }),
    };
  }

  plan.overallSafe = safety.overallSafe !== false;
  return plan;
}

export async function processUserRequest(userInput, context = {}) {
  const basePlan = await analyzeIntent(userInput, context);

  if (!Array.isArray(basePlan.tasks) || basePlan.tasks.length === 0) {
    return {
      type: "no_command",
      plan: basePlan,
      message:
        "I couldn't find any actionable steps. Can you be more specific?",
    };
  }

  let plan = await generateCommands(userInput, basePlan, context);

  const searchInfo = await analyzeSearchNeeds(userInput, plan, context);
  plan.search = searchInfo;

  plan = await validateSafety(userInput, plan, context);

  const runnableTasks = (plan.tasks || []).filter((t) => {
    if (t.type !== "shell_command" || !t.safety?.commands) return false;
    return t.safety.commands.every((c) => c.staticSafe && c.modelSafe);
  });

  if (!plan.overallSafe || runnableTasks.length === 0) {
    return {
      type: runnableTasks.length === 0 ? "no_safe_commands" : "unsafe_plan",
      plan,
      message:
        runnableTasks.length === 0
          ? "I couldn't find any safe commands to run automatically."
          : "Some commands look dangerous. Review them and confirm which to run.",
    };
  }

  return {
    type: "ok",
    plan,
    runnableTasks,
    message: "Review the plan and choose which commands to execute.",
  };
}
