/**
 * config.ts — Typed environment configuration with validation.
 *
 * Fails fast with a clear error message if required variables are missing.
 * Never logs or exposes private keys in error output.
 */

import 'dotenv/config';

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.includes('_HERE')) {
    throw new Error(
      `Missing environment variable: ${key}. Copy .env.example to .env and fill in your values.`
    );
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  const value = process.env[key];
  if (!value || value.includes('_HERE')) return fallback;
  return value;
}

export interface AgentConfig {
  /** Agent wallet private key — hex string with 0x prefix */
  readonly agentPrivateKey: `0x${string}`;
  /** Base Sepolia JSON-RPC URL */
  readonly baseSepoliaRpcUrl: string;
  /** The x402-gated resource URL to call */
  readonly resourceUrl: string;
  /** x402 facilitator URL for payment verification */
  readonly facilitatorUrl: string;
}

export interface ServerConfig {
  /** Port for the local x402 test server */
  readonly port: number;
  /** Address that receives payments */
  readonly payTo: `0x${string}`;
  /** x402 facilitator URL */
  readonly facilitatorUrl: string;
}

export function loadAgentConfig(): AgentConfig {
  const key = requireEnv('AGENT_PRIVATE_KEY');
  if (!key.startsWith('0x') || key.length !== 66) {
    throw new Error(
      'AGENT_PRIVATE_KEY must be a 0x-prefixed 64-character hex string (32 bytes).'
    );
  }

  return {
    agentPrivateKey: key as `0x${string}`,
    baseSepoliaRpcUrl: optionalEnv('BASE_SEPOLIA_RPC_URL', 'https://sepolia.base.org'),
    resourceUrl: optionalEnv('X402_RESOURCE_URL', 'http://localhost:4020/weather'),
    facilitatorUrl: optionalEnv('FACILITATOR_URL', 'https://x402.org/facilitator'),
  };
}

export function loadServerConfig(): ServerConfig {
  const payTo = requireEnv('PAY_TO');
  if (!payTo.startsWith('0x') || payTo.length !== 42) {
    throw new Error('PAY_TO must be a valid 0x-prefixed Ethereum address (42 characters).');
  }

  return {
    port: Number(optionalEnv('SERVER_PORT', '4020')),
    payTo: payTo as `0x${string}`,
    facilitatorUrl: optionalEnv('FACILITATOR_URL', 'https://x402.org/facilitator'),
  };
}
