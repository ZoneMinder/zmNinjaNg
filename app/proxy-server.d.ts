import type { Server } from 'node:http';

export function startProxyServer(port?: number): Server;

export function trustExtraCa(caFile?: string): void;
