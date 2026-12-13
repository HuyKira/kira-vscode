import * as http from 'http';
import * as https from 'https';
import { URL } from 'url';
import { normalizeBaseUrl } from './kiraApi';
import { StateStore } from './stateStore';

export class LocalKiraProxy {
  private server: http.Server | undefined;
  private running = false;
  private sharedWithAnotherWindow = false;
  private port = 24182;

  constructor(
    private readonly store: StateStore,
    private readonly getBaseUrl: () => string,
    private readonly log: (msg: string) => void
  ) {}

  getPort(): number {
    return this.port;
  }

  isRunning(): boolean {
    return this.running || this.sharedWithAnotherWindow;
  }

  getChatCompletionsUrl(): string {
    return `http://127.0.0.1:${this.port}/v1/chat/completions`;
  }

  async start(port: number): Promise<boolean> {
    if (this.server && this.port === port && this.running) {
      return true;
    }
    await this.stop();
    this.port = port;
    this.sharedWithAnotherWindow = false;

    const server = http.createServer((req, res) => {
      void this.handleRequest(req, res);
    });

    return new Promise<boolean>((resolve) => {
      server.once('error', async (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          const alive = await this.probeExistingHealth(port);
          if (alive) {
            this.sharedWithAnotherWindow = true;
            this.log(`Loopback proxy already running on 127.0.0.1:${port} (shared across VS Code windows).`);
            resolve(true);
            return;
          }
          this.log(`Port 127.0.0.1:${port} is in use by another process.`);
        } else {
          this.log(`Failed to start local proxy on 127.0.0.1:${port}: ${err.message}`);
        }
        resolve(false);
      });

      server.listen(port, '127.0.0.1', () => {
        this.server = server;
        this.running = true;
        this.log(`Local Kira proxy listening on http://127.0.0.1:${port}`);
        resolve(true);
      });
    });
  }

  async stop(): Promise<void> {
    this.running = false;
    this.sharedWithAnotherWindow = false;
    if (!this.server) {
      return;
    }
    const srv = this.server;
    this.server = undefined;
    await new Promise<void>((resolve) => {
      srv.close(() => resolve());
    });
  }

  private async probeExistingHealth(port: number): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      try {
        const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: controller.signal });
        if (!res.ok) {
          return false;
        }
        const data = (await res.json()) as { mode?: string };
        return data?.mode === 'kira-vscode-proxy';
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return false;
    }
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const method = (req.method || 'GET').toUpperCase();
    const pathname = (req.url || '/').split('?')[0];

    if (method === 'GET' && pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, mode: 'kira-vscode-proxy', port: this.port }));
      return;
    }

    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const apiKey = await this.store.pickApiKey();
    if (!apiKey) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: {
            message: 'No Kira API key configured in Kira AI Studio. Open Kira Studio in VS Code to add a key.',
            type: 'authentication_error',
          },
        })
      );
      return;
    }

    const baseUrl = normalizeBaseUrl(this.getBaseUrl());

    if (method === 'GET' && (pathname === '/v1/models' || pathname === '/models')) {
      this.forwardUpstream(`${baseUrl}/models`, 'GET', apiKey, undefined, res);
      return;
    }

    if (
      method === 'POST' &&
      (pathname === '/v1/chat/completions' || pathname === '/chat/completions')
    ) {
      let bodyBuf: Buffer;
      try {
        bodyBuf = await readBody(req);
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: `Invalid request body: ${String(err)}` } }));
        return;
      }

      const finalBody = this.applyThinkingIfNeeded(bodyBuf);
      this.forwardUpstream(`${baseUrl}/chat/completions`, 'POST', apiKey, finalBody, res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: `Unknown route: ${method} ${pathname}` } }));
  }

  private applyThinkingIfNeeded(raw: Buffer): Buffer {
    try {
      const parsed = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      const modelId = typeof parsed.model === 'string' ? parsed.model : '';
      if (!modelId) {
        return raw;
      }
      const model = this.store.getModels().find((m) => m.id === modelId);
      if (
        model &&
        model.thinking?.mode === 'enabled' &&
        model.thinking.defaultLevel &&
        parsed.reasoning_effort === undefined
      ) {
        parsed.reasoning_effort = model.thinking.defaultLevel;
        return Buffer.from(JSON.stringify(parsed), 'utf8');
      }
    } catch {
      // pass through untouched if not valid JSON
    }
    return raw;
  }

  private forwardUpstream(
    targetUrl: string,
    method: string,
    apiKey: string,
    body: Buffer | undefined,
    clientRes: http.ServerResponse
  ): void {
    const parsed = new URL(targetUrl);
    const isHttps = parsed.protocol === 'https:';
    const transport = isHttps ? https : http;

    const headers: Record<string, string | number> = {
      Authorization: `Bearer ${apiKey}`,
      Accept: '*/*',
    };
    if (body) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = body.length;
    }

    const upstreamReq = transport.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (isHttps ? 443 : 80),
        path: parsed.pathname + parsed.search,
        method,
        headers,
      },
      (upstreamRes) => {
        const outHeaders: http.OutgoingHttpHeaders = {};
        for (const [k, v] of Object.entries(upstreamRes.headers)) {
          if (v !== undefined && k.toLowerCase() !== 'transfer-encoding') {
            outHeaders[k] = v;
          }
        }
        clientRes.writeHead(upstreamRes.statusCode || 502, outHeaders);
        upstreamRes.pipe(clientRes);
      }
    );

    upstreamReq.on('error', (err) => {
      this.log(`Upstream proxy error: ${err.message}`);
      if (!clientRes.headersSent) {
        clientRes.writeHead(502, { 'Content-Type': 'application/json' });
      }
      clientRes.end(
        JSON.stringify({
          error: {
            message: `Kira AI upstream request failed: ${err.message}`,
            type: 'upstream_error',
          },
        })
      );
    });

    if (body) {
      upstreamReq.write(body);
    }
    upstreamReq.end();
  }
}

function readBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    const maxBytes = 25 * 1024 * 1024;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
