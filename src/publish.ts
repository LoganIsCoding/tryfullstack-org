import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { execSync } from 'node:child_process';
import { authenticate } from './auth.js';
import { verifyOrg, publishChallenge } from './api.js';

function getTrackedFiles(cwd: string): string[] {
    try {
        const output = execSync('git ls-files', { cwd, encoding: 'utf-8' });
        return output.trim().split('\n').filter(Boolean);
    } catch {
        throw new Error('Not a git repository. Initialize git and commit your files before publishing.');
    }
}

function readFilesAsBase64(cwd: string, paths: string[]): { path: string; content: string }[] {
    return paths.map(p => ({
        path: p,
        content: readFileSync(resolve(cwd, p)).toString('base64'),
    }));
}

function loadConfig(cwd: string) {
    const configPath = resolve(cwd, 'challenge.config.json');
    if (!existsSync(configPath)) {
        throw new Error('challenge.config.json not found. Run --scaffold first.');
    }
    try {
        return JSON.parse(readFileSync(configPath, 'utf-8'));
    } catch {
        throw new Error('challenge.config.json is not valid JSON.');
    }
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


export async function publish(orgSlug: string) {
    const cwd = process.cwd();

    console.log('\nAuthenticating...');
    const cliToken = await authenticate();
    console.log('Authenticated.\n');

    console.log(`Verifying membership in org '${orgSlug}'...`);
    const { orgName } = await verifyOrg(cliToken, orgSlug);
    console.log(`Verified. Publishing to: ${orgName}\n`);

    const repoName = await prompt('Repo name (will be published as <name>-Template): ');
    if (!repoName) throw new Error('Repo name is required.');

    const challengeName = await prompt('Challenge display name: ');
    if (!challengeName) throw new Error('Challenge name is required.');

    const description = await prompt('Short description (shown to candidates): ');
    if (!description) throw new Error('Description is required.');

    const stackInput = await prompt('Stack (comma-separated, e.g. React,TypeScript,Node): ');
    const stack = stackInput.split(',').map(s => s.trim()).filter(Boolean);
    if (stack.length === 0) throw new Error('At least one stack item is required.');

    console.log('\nReading tracked files...');
    const trackedPaths = getTrackedFiles(cwd);
    const files = readFilesAsBase64(cwd, trackedPaths);
    console.log(`  ${files.length} files found.\n`);

    const config = loadConfig(cwd);
    const challengeType = config.challengeType ?? 'bug_hunt';

    console.log('Publishing...');
    const challenge = await publishChallenge(cliToken, {
        orgSlug,
        repoName,
        challengeName,
        description,
        stack,
        challengeType,
        files,
        config,
    });

    console.log(`
Published successfully.

  Challenge ID : ${challenge.id}
  Repo         : ${repoName}-Template
  Org          : ${orgName}

Your challenge is now available in your org's assessment dashboard.
`);
}
