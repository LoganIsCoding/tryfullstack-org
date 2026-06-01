import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const GITIGNORE = `node_modules/
dist/
.env
challenge.config.json
CLAUDE.md
`;

const CLAUDE_MD_BUG_HUNT = `# FullStack Challenge Rubric Assistant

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
- **suboptimalApproaches**: Approaches that technically work but miss the point — treating a symptom instead of the cause, removing a feature instead of fixing it, or masking the problem without addressing it.

---

## Rules

- Do not invent bugs. Only document bugs that are intentionally planted.
- File paths must be relative to the repo root.
- Every field must be self-contained. Do not write "follows the existing pattern" — write what the pattern is.
- Do not add, remove, or rename any keys in \`challenge.config.json\`. Only fill in the values. The schema is fixed and the evaluator will reject configs that deviate from it.
- Do not add extra bugs beyond what was intentionally planted. Do not merge bugs or split one bug into multiple entries.
`;

const CLAUDE_MD_FEATURE = `# FullStack Challenge Rubric Assistant

You are helping fill out \`challenge.config.json\` for a FullStack Platform feature implementation challenge.

Your job is to read the codebase and write a rubric that is self-contained and precise enough for an AI evaluator to score candidate submissions without access to this repository. The evaluator will only see the candidate's commit history — embed enough specific context into every instruction that it can be applied from diffs alone.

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
- **suboptimalApproaches**: Implementations that partially satisfy the criterion but miss something — incomplete error handling, ignoring an edge case, using the right idea in the wrong place.

---

## Rules

- File paths must be relative to the repo root.
- Weights across all criteria must sum to 100.
- Every field must be self-contained. Do not write "follows the existing pattern" — write what the pattern is.
- Do not add, remove, or rename any keys in \`challenge.config.json\`. Only fill in the values. The schema is fixed and the evaluator will reject configs that deviate from it.
`;

function bugHuntConfig() {
    return {
        challengeType: 'bug_hunt',
        bugs: [
            {
                id: 'B1',
                file: '',
                category: '',
                description: '',
                outcome: '',
                acceptableApproaches: [],
                suboptimalApproaches: [],
            },
        ],
    };
}

function featureConfig() {
    return {
        challengeType: 'feature_implementation',
        spec: '',
        criteria: [
            {
                id: 'C1',
                description: '',
                weight: 100,
                outcome: '',
                acceptableApproaches: [],
                suboptimalApproaches: [],
            },
        ],
    };
}

function prompt(question: string): Promise<string> {
    return new Promise(resolve => {
        process.stdout.write(question);
        process.stdin.setEncoding('utf-8');
        process.stdin.resume();
        process.stdin.once('data', data => {
            process.stdin.pause();
            resolve(data.toString().trim());
        });
    });
}

export async function scaffold() {
    const cwd = process.cwd();

    const typeInput = await prompt('Challenge type — (1) bug_hunt  (2) feature_implementation: ');
    const isFeature = typeInput.trim() === '2' || typeInput.trim().toLowerCase().startsWith('f');
    const claudeMd = isFeature ? CLAUDE_MD_FEATURE : CLAUDE_MD_BUG_HUNT;
    const config = isFeature ? featureConfig() : bugHuntConfig();

    const files = [
        { name: '.gitignore', content: GITIGNORE },
        { name: 'CLAUDE.md', content: claudeMd },
        { name: 'challenge.config.json', content: JSON.stringify(config, null, 2) },
    ];

    for (const file of files) {
        const dest = resolve(cwd, file.name);
        if (existsSync(dest)) {
            console.log(`  skipped  ${file.name} (already exists)`);
        } else {
            writeFileSync(dest, file.content, 'utf-8');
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
