/**
 * agent.ts — AI agent that pays for x402-gated resources using Routex.
 *
 * Flow:
 *   1. Configure Routex with Base Sepolia (add more chains for multi-chain routing)
 *   2. Request an x402-gated resource
 *   3. Receive 402 Payment Required with payment instructions
 *   4. Routex evaluates all configured chains, picks the cheapest
 *   5. Sign and submit payment, receive the resource
 *
 * Run:  pnpm agent
 * Requires: .env configured (see .env.example)
 * Requires: local test server running (pnpm server) or any x402 endpoint
 */

import { createRouter, LocalFeeOracle } from '@routexcc/core';
import { createBaseAdapter } from '@routexcc/chain-base';
import { routexMiddleware } from '@routexcc/x402';
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';
import { loadAgentConfig } from './config.js';
import { createAgentSigner } from './signer.js';

async function main(): Promise<void> {
  // ── 1. Load config ──────────────────────────────────────────────────────
  const config = loadAgentConfig();
  console.log('Agent starting...');

  // ── 2. Create chain adapter ─────────────────────────────────────────────
  //    Add more adapters here for multi-chain routing:
  //    import { createStellarAdapter } from '@routexcc/chain-stellar';
  //    import { createSolanaAdapter } from '@routexcc/chain-solana';
  const viemClient = createPublicClient({
    chain: baseSepolia,
    transport: http(config.baseSepoliaRpcUrl),
  });

  const adapters = new Map([
    ['base', createBaseAdapter(viemClient, { testnet: true })],
    // ['stellar', createStellarAdapter(stellarKeypair)],
    // ['solana', createSolanaAdapter(solanaConnection)],
  ]);

  // ── 3. Create fee oracle and router ─────────────────────────────────────
  const feeOracle = new LocalFeeOracle({
    adapters,
    pollIntervalMs: 30_000,
  });
  feeOracle.start();

  const router = createRouter({
    adapters,
    feeOracle,
    strategy: 'cheapest',   // 'cheapest' | 'fastest' | 'balanced' | custom
    maxFeeAgeMs: 60_000,    // Reject stale fee estimates
  });

  // ── 4. Create signer (non-custodial) ───────────────────────────────────
  const signer = createAgentSigner({
    privateKey: config.agentPrivateKey,
    rpcUrl: config.baseSepoliaRpcUrl,
  });
  console.log(`Agent wallet: ${signer.address}`);

  // ── 5. Create x402 middleware ───────────────────────────────────────────
  const middleware = routexMiddleware({
    routeConfig: {
      adapters,
      feeOracle,
      strategy: 'cheapest',
      maxFeeAgeMs: 60_000,
    },
    signer,
    onRouteSelected: (result) => {
      console.log(`Routed to ${result.chainId} (fee: ${result.fee.feeUsd} USD)`);
    },
    onRouteFailed: (error) => {
      console.error('Routing failed:', error.message);
    },
  });

  // ── 6. Request the x402-gated resource ──────────────────────────────────
  console.log(`\nRequesting: ${config.resourceUrl}`);

  try {
    const response = await fetch(config.resourceUrl);

    if (response.status === 402) {
      console.log('Received 402 Payment Required — routing payment...');

      // Parse the 402 response body for payment requirements
      const body = await response.json();
      const parsed = middleware.parseResponse(response.status, body);

      if (parsed) {
        // Routex picks the best chain, signs the payment
        const { payload, chainId } = await middleware.handlePaymentRequired(parsed);
        console.log(`Payment signed for ${chainId}`);

        // Resubmit the request with the payment payload
        const paidResponse = await fetch(config.resourceUrl, {
          headers: {
            'X-PAYMENT': btoa(JSON.stringify(payload)),
          },
        });

        if (paidResponse.ok) {
          const data = await paidResponse.json();
          console.log('\nResource received:');
          console.log(JSON.stringify(data, null, 2));
        } else {
          console.error(`Payment rejected: ${paidResponse.status}`);
        }
      } else {
        console.error('Could not parse 402 response — no compatible payment option found.');
      }
    } else if (response.ok) {
      // Resource returned without payment (free endpoint or already paid)
      const data = await response.json();
      console.log('Resource (no payment required):');
      console.log(JSON.stringify(data, null, 2));
    } else {
      console.error(`Unexpected response: ${response.status}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error: ${error.message}`);
    }
    throw error;
  } finally {
    // ── 7. Cleanup ──────────────────────────────────────────────────────
    feeOracle.stop();
    console.log('\nAgent stopped.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
