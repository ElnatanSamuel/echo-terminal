# Echo / NovaShell – Phase 3: AI Command Pipeline (Gemini 1.5)

## 1. NLP Engine Architecture

**High‑level components**

- **Input Normalizer**
  - Cleans text, strips control characters, normalizes quotes/casing.
- **Intent & Plan Engine (Gemini)**
  - Prompt: classify intent, decompose into tasks, propose commands.
  - Returns **structured JSON** in a strict schema.
- **Safety Layer**
  - **Static analyzer**: regex/AST checks for dangerous commands.
  - **Model safety validator** (Gemini): "is this command safe?" with JSON yes/no.
- **Web Search Grounder (optional)**
  - Detects when web search is needed.
  - Uses the JSON output to build queries and injects retrieved info back into Gemini for command refinement.
- **Orchestrator**
  - Runs the pipeline steps:
    1. intent → plan JSON
    2. run safety
    3. optionally call web search
    4. finalize commands or ask user for clarification.
- **Execution Engine (Echo terminal)**
  - Displays plan to user, runs selected commands in terminal sessions.

---

## 2. Prompt Templates

Gemini 1.5 should be used with **JSON‑only** responses (`response_mime_type: "application/json"`).

### 2.1 Intent Parsing

```text
You are an AI assistant that turns natural language into a structured plan.

User request:
"{{user_input}}"

Operating system: {{os}}  (example: "macOS 15")
Shell: {{shell}}          (example: "zsh")

Return a JSON object ONLY, no extra text.

Goals:
- Infer the main intent (high level).
- Break it into ordered tasks.
- For each task, decide if it should run a shell command, use web search, or just respond in natural language.

JSON shape:
{
  "intent": {
    "label": "string",         // short name like "create-react-app"
    "description": "string"
  },
  "tasks": [
    {
      "id": "t1",
      "description": "string",
      "type": "shell_command" | "web_search" | "explanation",
      "estimatedRisk": "low" | "medium" | "high",
      "needsWebSearch": boolean
    }
  ],
  "overallPlan": "string",
  "confidence": 0.0-1.0
}
```

### 2.2 Command Generation

```text
You generate SAFE terminal commands from a high-level plan.

User request:
"{{user_input}}"

Operating system: {{os}}
Shell: {{shell}}

Plan (from previous step, JSON):
{{plan_json}}

For each task with type "shell_command", propose one or more shell commands.

Rules:
- Prefer non-destructive, idempotent commands.
- NEVER use commands that delete user data, reformat disks, or modify system config (e.g., "rm -rf /", "dd", "diskutil eraseDisk").
- For multi-step flows, keep commands short and composable.
- Assume working directory is the user’s home unless specified.

Respond ONLY with JSON:

{
  "tasks": [
    {
      "id": "t1",
      "description": "string",
      "shellCommands": ["command 1", "command 2"],
      "requiresElevatedPrivileges": boolean,
      "notes": "string"
    }
  ]
}
```

### 2.3 Web Search Grounding

```text
You decide what web searches are needed to complete the user's request.

User request:
"{{user_input}}"

Current plan JSON:
{{plan_json}}

If some tasks require external information (docs, examples), create focused web search queries.

Return ONLY this JSON:

{
  "searchNeeded": boolean,
  "queries": [
    {
      "taskId": "t2",
      "query": "exact query string",
      "reason": "why this search helps"
    }
  ]
}
```

### 2.4 Safety Validation

```text
You are a security reviewer for shell commands.

User request:
"{{user_input}}"

Operating system: {{os}}
Shell: {{shell}}

Planned tasks with commands:
{{commands_json}}

For each command, classify safety.

A command is DANGEROUS if it:
- Deletes or overwrites files/directories.
- Modifies system config or user dotfiles.
- Installs/uninstalls packages.
- Sends data to remote servers.
- Requires sudo or escalated privileges.

Return ONLY this JSON:

{
  "tasks": [
    {
      "id": "t1",
      "command": "exact string",
      "safe": boolean,
      "riskLevel": "low" | "medium" | "high",
      "reasons": "string",
      "suggestedAlternative": "string | null"
    }
  ],
  "overallSafe": boolean
}
```

---

## 3. JSON Schema for Structured Output

### 3.1 High-level result schema (planning + commands + safety)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "EchoCommandPlan",
  "type": "object",
  "required": ["intent", "tasks", "overallPlan", "confidence"],
  "properties": {
    "intent": {
      "type": "object",
      "required": ["label", "description"],
      "properties": {
        "label": { "type": "string" },
        "description": { "type": "string" }
      }
    },
    "tasks": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "description", "type"],
        "properties": {
          "id": { "type": "string" },
          "description": { "type": "string" },
          "type": {
            "type": "string",
            "enum": ["shell_command", "web_search", "explanation"]
          },
          "estimatedRisk": {
            "type": "string",
            "enum": ["low", "medium", "high"]
          },
          "needsWebSearch": { "type": "boolean" },
          "shellCommands": {
            "type": "array",
            "items": { "type": "string" }
          },
          "safety": {
            "type": "object",
            "properties": {
              "safe": { "type": "boolean" },
              "riskLevel": {
                "type": "string",
                "enum": ["low", "medium", "high"]
              },
              "reasons": { "type": "string" },
              "suggestedAlternative": {
                "type": ["string", "null"]
              }
            }
          }
        }
      }
    },
    "overallPlan": { "type": "string" },
    "confidence": {
      "type": "number",
      "minimum": 0,
      "maximum": 1
    },
    "search": {
      "type": "object",
      "properties": {
        "searchNeeded": { "type": "boolean" },
        "queries": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["taskId", "query", "reason"],
            "properties": {
              "taskId": { "type": "string" },
              "query": { "type": "string" },
              "reason": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```

---

## 4. Natural Language → Command Pipeline

1. **User types**: `"make a new react app and run it"` into Echo.
2. **Input Normalizer**
   - Cleans text, attaches context: `{ os: "macOS", shell: "zsh", cwd: "~/Projects" }`.
3. **Intent Parsing (Gemini call #1)**
   - Prompt uses template 2.1.
   - Parse to `intent + tasks + overallPlan + confidence`.
4. **Command Generation (Gemini call #2)**
   - For tasks with `type = "shell_command"`, call template 2.2.
   - Merge results into the same `tasks` array with `shellCommands`.
5. **Web Search Grounding (Gemini call #3, optional)**
   - Use template 2.3.
   - If `searchNeeded`, call some search API, then (optional) refine commands with another Gemini call including snippets.
6. **Static Safety Checks**
   - Run regex/heuristic checks on every `shellCommand` before running Gemini safety:
     - ban `rm -rf`, `sudo`, `shutdown`, `diskutil eraseDisk`, etc.
7. **Model Safety Validation (Gemini call #4)**
   - Use template 2.4.
   - Attach `safety` info to each task.
8. **Fallback Logic**
   - If no shell tasks OR `overallSafe=false`:
     - Ask user for confirmation or clarification.
   - If `searchNeeded=true` but search fails:
     - Tell user search failed; either proceed with partial plan or ask again.
9. **Execution**
   - Echo UI shows:
     - intent label
     - tasks list with safety indicators
   - User picks tasks to run; Echo streams command output into the terminal session.

---

## 5. Node.js Integration (Gemini + JSON + Safety)

This section describes the Node-side integration; actual implementation lives in `src/ai/`.

### 5.1 Gemini client

- `src/ai/geminiClient.js`
  - Wraps `@google/generative-ai` and exposes `getJsonModel()` configured with `responseMimeType: "application/json"`.

### 5.2 Static safety checks

- `src/ai/safety.js`
  - Regex-based pre-filter for obviously dangerous commands (`rm -rf`, `sudo`, `diskutil eraseDisk`, etc.).

### 5.3 NLP orchestrator

- `src/ai/nlpEngine.js`
  - Functions:
    - `analyzeIntent(userInput, context)`
    - `generateCommands(userInput, plan, context)`
    - `validateSafety(userInput, plan, context)`
    - `processUserRequest(userInput, context)`
  - Uses the prompt templates above and coordinates all Gemini calls.

---

## 6. Fallback Logic

High-level rules implemented in `processUserRequest`:

- **No tasks found** → return a `no_command` result and ask for clarification.
- **No safe commands** → return `no_safe_commands` with explanation.
- **Search required but failed** → mark search error and avoid guessing.
- **Unsafe plan** → return `unsafe_plan` and require explicit confirmation.

---

## 7. Worked Example

Input:

```text
make a new react app and run it
```

Example `EchoCommandPlan` (simplified):

```json
{
  "intent": {
    "label": "create-react-app-and-run",
    "description": "Create a new React application and start its development server."
  },
  "overallPlan": "Use a modern React setup tool (like Vite) to scaffold a new app, install dependencies, and run the dev server.",
  "confidence": 0.92,
  "tasks": [
    {
      "id": "t1",
      "description": "Create a new React app using Vite in the current directory.",
      "type": "shell_command",
      "estimatedRisk": "medium",
      "needsWebSearch": false,
      "shellCommands": [
        "npm create vite@latest my-react-app -- --template react"
      ],
      "safety": {
        "commands": [
          {
            "command": "npm create vite@latest my-react-app -- --template react",
            "staticSafe": true,
            "modelSafe": true,
            "riskLevel": "low",
            "reasons": "Scaffolds a new React project in a subfolder without deleting existing files.",
            "suggestedAlternative": null
          }
        ]
      }
    },
    {
      "id": "t2",
      "description": "Install dependencies for the new React app.",
      "type": "shell_command",
      "estimatedRisk": "medium",
      "needsWebSearch": false,
      "shellCommands": ["cd my-react-app && npm install"],
      "safety": {
        "commands": [
          {
            "command": "cd my-react-app && npm install",
            "staticSafe": true,
            "modelSafe": true,
            "riskLevel": "low",
            "reasons": "Installs npm packages locally in the new app.",
            "suggestedAlternative": null
          }
        ]
      }
    },
    {
      "id": "t3",
      "description": "Run the React development server.",
      "type": "shell_command",
      "estimatedRisk": "low",
      "needsWebSearch": false,
      "shellCommands": ["cd my-react-app && npm run dev"],
      "safety": {
        "commands": [
          {
            "command": "cd my-react-app && npm run dev",
            "staticSafe": true,
            "modelSafe": true,
            "riskLevel": "low",
            "reasons": "Starts a local dev server without modifying system state.",
            "suggestedAlternative": null
          }
        ]
      }
    }
  ],
  "search": {
    "searchNeeded": false,
    "queries": []
  },
  "overallSafe": true
}
```
