# x402 Agent Starter — AI Agent Integration Guide

> Template for building AI agents that pay for x402 resources using Routex multi-chain routing.
> Clone this repo when you need an agent that handles HTTP 402 Payment Required responses automatically.

## When to Use This Template

Use this when building an AI agent that:
- Calls x402-gated APIs (any API returning HTTP 402)
- Needs to pay with USDC across multiple blockchains
- Should automatically pick the cheapest or fastest chain
- Requires non-custodial payment signing

## Setup

```bash
git clone https://github.com/routexcc/x402-agent-starter.git
cd x402-agent-starter
pnpm install
cp .env.example .env
# Fill in AGENT_PRIVATE_KEY and PAY_TO
pnpm server   # Terminal 1: start test server
pnpm agent    # Terminal 2: run the agent
```

## Key Files

- `src/agent.ts` — Main agent loop: request → 402 → Routex routes → pay → receive resource
- `src/signer.ts` — Non-custodial viem wallet signer implementing Routex Signer interface
- `src/config.ts` — Typed env config with validation (fails fast on missing vars)
- `src/server.ts` — Local x402-gated test server returning 402 with payment requirements

## Adding Multi-Chain Routing

```bash
pnpm add @routexcc/chain-stellar @routexcc/chain-solana
```

```typescript
const adapters = new Map([
  ['base', createBaseAdapter(viemClient, { testnet: true })],
  ['stellar', createStellarAdapter(stellarKeypair)],
  ['solana', createSolanaAdapter(solanaConnection)],
]);
// Routex automatically picks the cheapest chain for each payment
```

## Dependencies

| Package | Purpose |
|---------|---------|
| `@routexcc/core` | Router engine, fee oracle, strategies |
| `@routexcc/chain-base` | Base chain adapter |
| `@routexcc/x402` | x402 middleware (intercepts 402 responses) |
| `viem` | Ethereum client and wallet signing |

## Links

- Routex: https://github.com/routexcc/routex
- npm: https://www.npmjs.com/package/@routexcc/core
- x402: https://www.x402.org
