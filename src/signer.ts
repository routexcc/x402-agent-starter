/**
 * signer.ts — Non-custodial signer wrapping a viem wallet.
 *
 * Implements the Routex Signer interface. The private key is only used
 * inside viem's signing functions — Routex never accesses it directly.
 *
 * Security invariants:
 *   - Private key is passed to viem once at construction, never stored elsewhere.
 *   - No function on this module returns, logs, or serializes the private key.
 *   - The Signer interface exposes only sign() and signTypedData().
 */

import { createWalletClient, http, type WalletClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import type { Signer } from '@routexcc/core';

export interface CreateSignerOptions {
  /** 0x-prefixed 32-byte hex private key */
  privateKey: `0x${string}`;
  /** JSON-RPC URL for the signing chain */
  rpcUrl: string;
}

export function createAgentSigner(options: CreateSignerOptions): Signer & { address: string } {
  const account = privateKeyToAccount(options.privateKey);

  const walletClient: WalletClient = createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(options.rpcUrl),
  });

  return {
    address: account.address,

    async sign(data: Uint8Array): Promise<Uint8Array> {
      const signature = await walletClient.signMessage({
        account,
        message: { raw: data },
      });
      // Convert hex signature to Uint8Array
      const hex = signature.slice(2);
      const bytes = new Uint8Array(hex.length / 2);
      for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
      }
      return bytes;
    },

    async signTypedData(
      domain: Record<string, unknown>,
      types: Record<string, unknown>,
      value: Record<string, unknown>
    ): Promise<string> {
      return walletClient.signTypedData({
        account,
        domain: domain as any,
        types: types as any,
        primaryType: Object.keys(types).find((k) => k !== 'EIP712Domain') ?? '',
        message: value as any,
      });
    },
  };
}
