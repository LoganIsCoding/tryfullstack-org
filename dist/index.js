#!/usr/bin/env node

// src/index.ts
import { program } from "commander";

// src/scaffold.ts
import { writeFileSync, existsSync } from "fs";
import { resolve } from "path";
var GITIGNORE = `node_modules/
dist/
.env
challenge.config.json
CLAUDE.md
`;
var CLAUDE_MD_BUG_HUNT = `# FullStack Challenge Rubric Assistant

You are helping fill out \`challenge.config.json\` for a FullStack Platform bug hunt challenge.

Your job is to read the codebase, identify the intentional bugs, and write a rubric that is self-contained and precise enough for an AI evaluator to score candidate submissions without access to this repository. Every instruction you write must embed enough specific context that the evaluator can apply it from the diff alone.

---

## For each bug

- **id**: "B1", "B2", etc.
- **file**: Relative path to the file containing the bug.
- **category**: One of: \`logic\`, \`query\`, \`async\`, \`state\`, \`security\`, \`caching\`
- **description**: What the bug is and what symptom a developer would observe in the running app. Be specific.
- **outcome**: What correct behavior looks like after the fix. Describe it in terms of observable behavior, not just "the bug is fixed."
- **acceptableApproaches**: Valid fixes. Include the most direct fix and reasonable alternatives.
- **suboptimalApproaches**: Approaches that technically work but miss the point \u2014 treating a symptom instead of the cause, removing a feature instead of fixing it, or masking the problem without addressing it.

---

## Rules

- Do not invent bugs. Only document bugs that are intentionally planted.
- File paths must be relative to the repo root.
- Every field must be self-contained. Do not write "follows the existing pattern" \u2014 write what the pattern is.
- Do not add, remove, or rename any keys in \`challenge.config.json\`. Only fill in the values. The schema is fixed and the evaluator will reject configs that deviate from it.
- Do not add extra bugs beyond what was intentionally planted. Do not merge bugs or split one bug into multiple entries.
`;
var CLAUDE_MD_FEATURE = `# FullStack Challenge Rubric Assistant

You are helping fill out \`challenge.config.json\` for a FullStack Platform feature implementation challenge.

Your job is to read the codebase and write a rubric that is self-contained and precise enough for an AI evaluator to score candidate submissions without access to this repository. The evaluator will only see the candidate's commit history \u2014 embed enough specific context into every instruction that it can be applied from diffs alone.

---

## spec

Write a clear, unambiguous description of the feature the candidate is expected to implement. Include:
- What the feature should do from a user or API perspective
- Any constraints (input validation, error handling, specific response shapes)
- What already exists in the codebase that the candidate should build on or integrate with

---

## For each criterion

- **id**: "C1", "C2", etc.
- **description**: What this criterion is checking, in one sentence.
- **weight**: Integer, all weights must sum to 100.
- **outcome**: What passing looks like. Describe observable behavior or output, not implementation details.
- **acceptableApproaches**: Valid implementations.
- **suboptimalApproaches**: Implementations that partially satisfy the criterion but miss something \u2014 incomplete error handling, ignoring an edge case, using the right idea in the wrong place.

---

## Rules

- File paths must be relative to the repo root.
- Weights across all criteria must sum to 100.
- Every field must be self-contained. Do not write "follows the existing pattern" \u2014 write what the pattern is.
- Do not add, remove, or rename any keys in \`challenge.config.json\`. Only fill in the values. The schema is fixed and the evaluator will reject configs that deviate from it.
`;
function bugHuntConfig() {
  return {
    challengeType: "bug_hunt",
    bugs: [
      {
        id: "B1",
        file: "",
        category: "",
        description: "",
        outcome: "",
        acceptableApproaches: [],
        suboptimalApproaches: []
      }
    ]
  };
}
function featureConfig() {
  return {
    challengeType: "feature_implementation",
    spec: "",
    criteria: [
      {
        id: "C1",
        description: "",
        weight: 100,
        outcome: "",
        acceptableApproaches: [],
        suboptimalApproaches: []
      }
    ]
  };
}
function prompt(question) {
  return new Promise((resolve3) => {
    process.stdout.write(question);
    process.stdin.setEncoding("utf-8");
    process.stdin.resume();
    process.stdin.once("data", (data) => {
      process.stdin.pause();
      resolve3(data.toString().trim());
    });
  });
}
async function scaffold() {
  const cwd = process.cwd();
  const typeInput = await prompt("Challenge type \u2014 (1) bug_hunt  (2) feature_implementation: ");
  const isFeature = typeInput.trim() === "2" || typeInput.trim().toLowerCase().startsWith("f");
  const claudeMd = isFeature ? CLAUDE_MD_FEATURE : CLAUDE_MD_BUG_HUNT;
  const config = isFeature ? featureConfig() : bugHuntConfig();
  const files = [
    { name: ".gitignore", content: GITIGNORE },
    { name: "CLAUDE.md", content: claudeMd },
    { name: "challenge.config.json", content: JSON.stringify(config, null, 2) }
  ];
  for (const file of files) {
    const dest = resolve(cwd, file.name);
    if (existsSync(dest)) {
      console.log(`  skipped  ${file.name} (already exists)`);
    } else {
      writeFileSync(dest, file.content, "utf-8");
      console.log(`  created  ${file.name}`);
    }
  }
  console.log(`
Scaffold complete. Next steps:

  1. Build your challenge repo in this directory
  2. Fill out challenge.config.json (use CLAUDE.md to prompt your agent)
  3. Run: npx tryfullstack-org --publish --org <your-org-slug>
`);
}

// src/publish.ts
import { readFileSync, existsSync as existsSync2 } from "fs";
import { resolve as resolve2 } from "path";
import { execSync } from "child_process";

// src/auth.ts
import { createServer } from "http";
import open from "open";
var AUTH_PORT = 9876;
var APP_URL = "https://tryfullstack.dev";
async function authenticate() {
  return new Promise((resolve3, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url, `http://localhost:${AUTH_PORT}`);
      const token = url.searchParams.get("token");
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`
                <html><body style="font-family:sans-serif;padding:40px;text-align:center">
                    <h2>Authenticated</h2>
                    <p>You can close this tab and return to your terminal.</p>
                </body></html>
            `);
      server.close();
      if (token) {
        resolve3(token);
      } else {
        reject(new Error("No token received from auth callback"));
      }
    });
    server.listen(AUTH_PORT, () => {
      const authUrl = `${APP_URL}/cli-auth?port=${AUTH_PORT}`;
      console.log(`Opening browser for authentication...`);
      console.log(`If the browser doesn't open, visit: ${authUrl}
`);
      open(authUrl).catch(() => {
      });
    });
    server.on("error", reject);
    setTimeout(() => {
      server.close();
      reject(new Error("Authentication timed out after 5 minutes."));
    }, 5 * 60 * 1e3);
  });
}

// src/api.ts
var BASE = "https://api-production-f27c.up.railway.app";
async function verifyOrg(cliToken, orgSlug) {
  const res = await fetch(`${BASE}/orgs/cli/verify?orgSlug=${encodeURIComponent(orgSlug)}`, {
    headers: { "x-cli-token": cliToken }
  });
  if (res.status === 401) throw new Error("Invalid or expired token. Run with --publish again to re-authenticate.");
  if (res.status === 403) throw new Error("You must be an owner or admin of this org.");
  if (res.status === 400) throw new Error(`Organization '${orgSlug}' not found.`);
  if (!res.ok) throw new Error(`Verification failed: ${res.status}`);
  return res.json();
}
async function publishChallenge(cliToken, payload) {
  const res = await fetch(`${BASE}/orgs/cli/publish`, {
    method: "POST",
    headers: {
      "x-cli-token": cliToken,
      "content-type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (res.status === 401) throw new Error("Invalid or expired token. Run with --publish again to re-authenticate.");
  if (res.status === 403) throw new Error("You must be an owner or admin of this org.");
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message ?? `Publish failed: ${res.status}`);
  }
  return res.json();
}

// src/publish.ts
function getTrackedFiles(cwd) {
  try {
    const output = execSync("git ls-files", { cwd, encoding: "utf-8" });
    return output.trim().split("\n").filter(Boolean);
  } catch {
    throw new Error("Not a git repository. Initialize git and commit your files before publishing.");
  }
}
function readFilesAsBase64(cwd, paths) {
  return paths.map((p) => ({
    path: p,
    content: readFileSync(resolve2(cwd, p)).toString("base64")
  }));
}
function loadConfig(cwd) {
  const configPath = resolve2(cwd, "challenge.config.json");
  if (!existsSync2(configPath)) {
    throw new Error("challenge.config.json not found. Run --scaffold first.");
  }
  try {
    return JSON.parse(readFileSync(configPath, "utf-8"));
  } catch {
    throw new Error("challenge.config.json is not valid JSON.");
  }
}
function prompt2(question) {
  return new Promise((resolve3) => {
    process.stdout.write(question);
    process.stdin.setEncoding("utf-8");
    process.stdin.resume();
    process.stdin.once("data", (data) => {
      process.stdin.pause();
      resolve3(data.toString().trim());
    });
  });
}
async function publish(orgSlug) {
  const cwd = process.cwd();
  console.log("\nAuthenticating...");
  const cliToken = await authenticate();
  console.log("Authenticated.\n");
  console.log(`Verifying membership in org '${orgSlug}'...`);
  const { orgName } = await verifyOrg(cliToken, orgSlug);
  console.log(`Verified. Publishing to: ${orgName}
`);
  const repoName = await prompt2("Repo name (will be published as <name>-Template): ");
  if (!repoName) throw new Error("Repo name is required.");
  const challengeName = await prompt2("Challenge display name: ");
  if (!challengeName) throw new Error("Challenge name is required.");
  const description = await prompt2("Short description (shown to candidates): ");
  if (!description) throw new Error("Description is required.");
  const stackInput = await prompt2("Stack (comma-separated, e.g. React,TypeScript,Node): ");
  const stack = stackInput.split(",").map((s) => s.trim()).filter(Boolean);
  if (stack.length === 0) throw new Error("At least one stack item is required.");
  console.log("\nReading tracked files...");
  const trackedPaths = getTrackedFiles(cwd);
  const files = readFilesAsBase64(cwd, trackedPaths);
  console.log(`  ${files.length} files found.
`);
  const config = loadConfig(cwd);
  const challengeType = config.challengeType ?? "bug_hunt";
  console.log("Publishing...");
  const challenge = await publishChallenge(cliToken, {
    orgSlug,
    repoName,
    challengeName,
    description,
    stack,
    challengeType,
    files,
    config
  });
  console.log(`
Published successfully.

  Challenge ID : ${challenge.id}
  Repo         : ${repoName}-Template
  Org          : ${orgName}

Your challenge is now available in your org's assessment dashboard.
`);
}

// src/index.ts
program.name("tryfullstack-org").description("FullStack Platform CLI for org challenge publishing").version("1.0.0");
program.option("--scaffold", "Scaffold a new challenge repo in the current directory").option("--publish", "Publish the current repo as an org challenge").option("--org <slug>", "Org slug (required with --publish)");
program.parse();
var opts = program.opts();
if (opts.scaffold) {
  scaffold();
} else if (opts.publish) {
  if (!opts.org) {
    console.error("Error: --org <slug> is required with --publish");
    process.exit(1);
  }
  publish(opts.org).catch((err) => {
    console.error(`
Error: ${err.message}`);
    process.exit(1);
  });
} else {
  program.help();
}
