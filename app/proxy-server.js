import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import https from 'https';
import fs from 'fs';
import tls from 'tls';
import dotenv from 'dotenv';
import { pathToFileURL } from 'url';

const app = express();
const PORT = 3001;
const allowInsecure = process.env.ZM_PROXY_INSECURE === '1';

// Enable CORS for all requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, X-Target-Host, skip-auth');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  next();
});

// Image proxy that routes based on URL query parameter
// This is used for images to avoid CORS issues in dev mode
app.get('/image-proxy', async (req, res) => {
  const targetUrl = req.query.url;

  if (!targetUrl) {
    return res.status(400).json({ error: 'Missing url query parameter' });
  }



  try {
    // Use built-in fetch (Node 18+) or fall back to node-fetch
    const fetchFn = globalThis.fetch || (await import('node-fetch')).default;
    const isHttps = targetUrl.startsWith('https://');
    const response = await fetchFn(targetUrl, {
      ...(allowInsecure && isHttps && fetchFn !== globalThis.fetch
        ? { agent: new https.Agent({ rejectUnauthorized: false }) }
        : {}),
    });

    if (!response.ok) {
      console.error(`[Image Proxy Error] ${response.status} ${response.statusText}`);
      return res.status(response.status).send(`Failed to fetch image: ${response.statusText}`);
    }

    // Forward the content type
    const contentType = response.headers.get('content-type');
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }

    // Stream the response body
    if (response.body) {
      // Check if it's a Node.js stream (node-fetch)
      if (typeof response.body.pipe === 'function') {
        response.body.pipe(res);
      }
      // Check if it's a Web ReadableStream (native fetch)
      else if (typeof response.body.getReader === 'function') {
        const reader = response.body.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(value);
          }
          res.end();
        } catch (err) {
          console.error('[Image Proxy Error] Stream error:', err);
          res.end();
        }
      }
      else {
        // Fallback for unknown body type
        const buffer = await response.arrayBuffer();
        res.send(Buffer.from(buffer));
      }
    } else {
      res.end();
    }
  } catch (error) {
    console.error('[Image Proxy Error]', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Dynamic proxy that routes based on X-Target-Host header
app.use('/proxy', (req, res, next) => {
  const targetHost = req.headers['x-target-host'];

  if (!targetHost) {
    return res.status(400).json({ error: 'Missing X-Target-Host header' });
  }



  const proxy = createProxyMiddleware({
    target: targetHost,
    changeOrigin: true,
    pathRewrite: {
      '^/proxy': '', // Remove /proxy prefix
    },
    // http-proxy-middleware v3 reads hooks from `on` only.
    on: {
      proxyReq: (proxyReq) => {
        // Remove our custom header before forwarding
        proxyReq.removeHeader('x-target-host');
        // Disable compression to avoid issues
        proxyReq.removeHeader('accept-encoding');
        proxyReq.setHeader('accept-encoding', 'identity');
      },
      error: (err, req, res) => {
        console.error('[Proxy Error]', err.message);
        res.status(500).json({ error: err.message });
      },
    },
  });

  proxy(req, res, next);
});

export function startProxyServer(port = PORT) {
  // Loopback only.
  return app.listen(port, '127.0.0.1', () => {
    console.log(`Proxy server running on http://localhost:${port}`);
  });
}

// A ZoneMinder whose certificate comes from a private CA fails every proxied
// request with "unable to verify the first certificate". ZM_CA_FILE in app/.env
// names that CA's PEM file, and it is trusted on top of Node's own list. It is
// read here rather than through NODE_EXTRA_CA_CERTS, which Node reads only at
// startup and so only works when the shell that starts the proxy exports it.
export function trustExtraCa(caFile = process.env.ZM_CA_FILE) {
  if (!caFile) return;
  tls.setDefaultCACertificates([...tls.getCACertificates('default'), fs.readFileSync(caFile, 'utf8')]);
  console.log(`Proxy server trusts the CA in ${caFile}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dotenv.config({ path: new URL('./.env', import.meta.url), quiet: true });
  trustExtraCa();
  startProxyServer();
}
