import { createServer } from 'node:http';
import open from 'open';

const AUTH_PORT = 9876;
const APP_URL = 'https://tryfullstack.dev';

export async function authenticate(): Promise<string> {
    return new Promise((resolve, reject) => {
        const server = createServer((req, res) => {
            const url = new URL(req.url!, `http://localhost:${AUTH_PORT}`);
            const token = url.searchParams.get('token');

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(`
                <html><body style="font-family:sans-serif;padding:40px;text-align:center">
                    <h2>Authenticated</h2>
                    <p>You can close this tab and return to your terminal.</p>
                </body></html>
            `);

            server.close();

            if (token) {
                resolve(token);
            } else {
                reject(new Error('No token received from auth callback'));
            }
        });

        server.listen(AUTH_PORT, () => {
            const authUrl = `${APP_URL}/cli-auth?port=${AUTH_PORT}`;
            console.log(`Opening browser for authentication...`);
            console.log(`If the browser doesn't open, visit: ${authUrl}\n`);
            open(authUrl).catch(() => {});
        });

        server.on('error', reject);

        setTimeout(() => {
            server.close();
            reject(new Error('Authentication timed out after 5 minutes.'));
        }, 5 * 60 * 1000);
    });
}
