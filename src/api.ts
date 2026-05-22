const BASE = 'https://api-production-f27c.up.railway.app';

export async function verifyOrg(cliToken: string, orgSlug: string) {
    const res = await fetch(`${BASE}/orgs/cli/verify?orgSlug=${encodeURIComponent(orgSlug)}`, {
        headers: { 'x-cli-token': cliToken },
    });
    if (res.status === 401) throw new Error('Invalid or expired token. Run with --publish again to re-authenticate.');
    if (res.status === 403) throw new Error('You must be an owner or admin of this org.');
    if (res.status === 400) throw new Error(`Organization '${orgSlug}' not found.`);
    if (!res.ok) throw new Error(`Verification failed: ${res.status}`);
    return res.json() as Promise<{ orgId: string; orgName: string }>;
}

export async function publishChallenge(cliToken: string, payload: {
    orgSlug: string;
    repoName: string;
    challengeName: string;
    description: string;
    stack: string[];
    challengeType: string;
    files: { path: string; content: string }[];
    config: unknown;
}) {
    const res = await fetch(`${BASE}/orgs/cli/publish`, {
        method: 'POST',
        headers: {
            'x-cli-token': cliToken,
            'content-type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    if (res.status === 401) throw new Error('Invalid or expired token. Run with --publish again to re-authenticate.');
    if (res.status === 403) throw new Error('You must be an owner or admin of this org.');
    if (!res.ok) {
        const body = await res.json().catch(() => ({})) as any;
        throw new Error(body?.message ?? `Publish failed: ${res.status}`);
    }
    return res.json();
}
