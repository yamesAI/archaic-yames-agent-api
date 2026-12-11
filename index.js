"use strict";
/**
 * archaic-yames — zero-dependency client for the Archaic Yames Agent Services API.
 * Traditional astrology timing for agents: the sky today, day checks, creation
 * charts, and full paid readings (x402, USDC on Base).
 *
 * Works anywhere global fetch exists (Node 18+, browsers, workers, Deno, Bun).
 *
 *   const { ArchaicYames } = require("archaic-yames");
 *   const sky = new ArchaicYames();
 *   const today = await sky.skyToday();
 */

const DEFAULT_BASE = "https://archaic-yames.uk";

class PaymentRequired extends Error {
  constructor(requirements, status) {
    super("Payment required (x402). See .requirements for the accepts[] options.");
    this.name = "PaymentRequired";
    this.status = status;
    this.requirements = requirements;
  }
}

class ArchaicYames {
  /**
   * @param {object} [opts]
   * @param {string} [opts.baseUrl]  API origin. Default https://archaic-yames.uk
   * @param {string} [opts.apiKey]   Monthly key ($29/mo) — unlocks premium without per-call payment.
   * @param {function} [opts.fetchWithPayment]  An x402-capable fetch (e.g. from
   *   @coinbase/x402 or x402-fetch) used for premium calls when no apiKey is set.
   */
  constructor(opts = {}) {
    this.baseUrl = (opts.baseUrl || DEFAULT_BASE).replace(/\/+$/, "");
    this.apiKey = opts.apiKey || null;
    this.fetchWithPayment = opts.fetchWithPayment || null;
  }

  async _request(method, path, body) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (this.apiKey) headers["X-API-Key"] = this.apiKey;
    const doFetch = this.fetchWithPayment || fetch;
    const res = await doFetch(this.baseUrl + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch (_) { /* leave null */ }
    if (res.status === 402) {
      throw new PaymentRequired(data, res.status);
    }
    if (!res.ok) {
      const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
      throw new Error(`Archaic Yames API: ${msg}`);
    }
    return data;
  }

  /** The API index: every endpoint and price. Free. */
  index() { return this._request("GET", "/api/v1"); }

  /** Today's best and avoid windows, Moon sign, mansion and phase. Free. */
  skyToday() { return this._request("GET", "/api/v1/sky/today"); }

  /** The same sky read for one date (YYYY-MM-DD) in the rolling window. Free. */
  skyDay(date) { return this._request("GET", `/api/v1/sky/day?date=${encodeURIComponent(date)}`); }

  /**
   * Basic creation/birth chart. Free.
   * @param {{date:string, time:string, timezone:string, lat?:number, lon?:number}} chart
   * Add lat/lon to get the Ascendant and chart ruler.
   */
  creationChart(chart) { return this._request("POST", "/api/v1/chart/creation", chart); }

  /**
   * Premium endpoints. Pay per call with x402 (pass fetchWithPayment) or use a
   * monthly apiKey. Without either, these throw PaymentRequired carrying the
   * x402 accepts[] requirements.
   */
  powerDays(body) { return this._request("POST", "/api/v1/premium/power-days", body); }       // $3 USDC
  oneQuestion(body) { return this._request("POST", "/api/v1/premium/one-question", body); }   // $10 USDC
  gateElection(body) { return this._request("POST", "/api/v1/premium/gate-election", body); } // $25 USDC
  moneyCareer(body) { return this._request("POST", "/api/v1/premium/money-career", body); }   // $25 USDC
  fullChart(body) { return this._request("POST", "/api/v1/premium/full-chart", body); }       // $50 USDC
}

module.exports = { ArchaicYames, PaymentRequired };
