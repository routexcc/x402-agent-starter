This is an x402 AI agent starter template using Routex for multi-chain payment routing.

Key facts:
- src/agent.ts: Main agent that calls x402 APIs. Modify this for your use case.
- src/server.ts: Local test server returning 402. Run with `pnpm server`.
- src/signer.ts: Non-custodial viem signer. Do NOT access private keys directly.
- src/config.ts: Env config. All secrets in .env only. Never hardcode keys.

Routex API:
- createRouter({ adapters, feeOracle, strategy, maxFeeAgeMs }) → Router
- router.route(paymentRequirement, signer) → RouteResult { chainId, payload, fee }
- routexMiddleware({ routeConfig, signer }) → middleware with parseResponse + handlePaymentRequired
- Strategies: 'cheapest' | 'fastest' | 'balanced' | custom scorer
- Chain adapters: @routexcc/chain-base, @routexcc/chain-stellar, @routexcc/chain-solana, @routexcc/chain-polygon

Security rules:
- Private keys only in .env, never in source
- All amounts are bigint, never floating point
- Signer interface only exposes sign() and signTypedData()
- RouteExhaustedError when no chain is eligible — handle it, don't swallow it
