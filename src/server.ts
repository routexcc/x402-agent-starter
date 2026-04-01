/**
 * server.ts — Minimal x402-gated Express server for local testing.
 *
 * Exposes a single endpoint that requires x402 payment:
 *   GET /weather → returns weather data after payment verification
 *
 * This server is for development/testing only. In production,
 * you'd integrate x402 middleware into your existing API server.
 *
 * Run:  pnpm server
 * Then: pnpm agent  (in another terminal)
 */

import express from 'express';
import { loadServerConfig } from './config.js';

const config = loadServerConfig();
const app = express();

app.use(express.json());

/**
 * x402-gated endpoint.
 *
 * Returns a 402 Payment Required response with payment instructions
 * when no valid X-PAYMENT header is present.
 *
 * In production, you'd use @x402/express paymentMiddleware:
 *   import { paymentMiddleware } from '@x402/express';
 *   app.use(paymentMiddleware({ ... }));
 *
 * This simplified version demonstrates the 402 response format
 * so you can test the Routex agent without additional dependencies.
 */
app.get('/weather', (req, res) => {
  const paymentHeader = req.headers['x-payment'];

  if (!paymentHeader) {
    // Return 402 with payment requirements that Routex will parse
    res.status(402).json({
      x402Version: 1,
      paymentRequirements: [
        {
          scheme: 'exact',
          network: 'base-sepolia',
          maxAmountRequired: '1000',    // 0.001 USDC (6 decimals)
          resource: `http://localhost:${config.port}/weather`,
          description: 'Current weather data',
          mimeType: 'application/json',
          payTo: config.payTo,
          maxTimeoutSeconds: 60,
          asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // USDC Base Sepolia
          extra: {},
        },
      ],
    });
    return;
  }

  // In production, verify the payment via the facilitator here.
  // For local testing, accept any X-PAYMENT header.
  console.log(`[${new Date().toISOString()}] Payment received, serving resource.`);

  res.json({
    location: 'Zagreb, HR',
    temperature: 18,
    unit: 'celsius',
    conditions: 'partly cloudy',
    humidity: 55,
    wind_kph: 12,
    timestamp: new Date().toISOString(),
  });
});

// Health check (free, no payment)
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

app.listen(config.port, () => {
  console.log(`x402 test server running at http://localhost:${config.port}`);
  console.log(`  Pay-gated:  GET /weather`);
  console.log(`  Free:       GET /health`);
  console.log(`  Pay-to:     ${config.payTo}`);
  console.log(`\nRun "pnpm agent" in another terminal to test.\n`);
});
