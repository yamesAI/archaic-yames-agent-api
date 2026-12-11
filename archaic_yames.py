"""archaic-yames — zero-dependency client for the Archaic Yames Agent Services API.

Traditional astrology timing for agents: the sky today, day checks, creation
charts, and full paid readings (x402, USDC on Base). Standard library only.

    from archaic_yames import ArchaicYames
    sky = ArchaicYames()
    today = sky.sky_today()
"""

import json
import urllib.request
import urllib.error

DEFAULT_BASE = "https://archaic-yames.uk"


class PaymentRequired(Exception):
    """Raised on HTTP 402. ``requirements`` carries the x402 accepts[] options."""

    def __init__(self, requirements, status=402):
        super().__init__("Payment required (x402). See .requirements for the accepts[] options.")
        self.status = status
        self.requirements = requirements


class ArchaicYames:
    def __init__(self, base_url=DEFAULT_BASE, api_key=None):
        """
        api_key: a monthly key ($29/mo) that unlocks every premium endpoint via
        the X-API-Key header, no per-call payment needed.
        """
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key

    def _request(self, method, path, body=None):
        headers = {"Accept": "application/json", "User-Agent": "archaic-yames-python/0.1.0"}
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode("utf-8")
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        req = urllib.request.Request(self.base_url + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req) as res:
                return json.loads(res.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            raw = e.read().decode("utf-8", "replace")
            try:
                parsed = json.loads(raw)
            except ValueError:
                parsed = None
            if e.code == 402:
                raise PaymentRequired(parsed, e.code)
            msg = (parsed or {}).get("error") or (parsed or {}).get("message") or f"HTTP {e.code}"
            raise RuntimeError(f"Archaic Yames API: {msg}")

    # --- Free tier -------------------------------------------------------
    def index(self):
        """The API index: every endpoint and price."""
        return self._request("GET", "/api/v1")

    def sky_today(self):
        """Today's best and avoid windows, Moon sign, mansion and phase."""
        return self._request("GET", "/api/v1/sky/today")

    def sky_day(self, date):
        """The same sky read for one date (YYYY-MM-DD) in the rolling window."""
        return self._request("GET", f"/api/v1/sky/day?date={date}")

    def creation_chart(self, date, time, timezone, lat=None, lon=None):
        """Basic creation/birth chart. Add lat/lon for Ascendant + chart ruler."""
        body = {"date": date, "time": time, "timezone": timezone}
        if lat is not None:
            body["lat"] = lat
        if lon is not None:
            body["lon"] = lon
        return self._request("POST", "/api/v1/chart/creation", body)

    # --- Premium (x402 per call, or a monthly api_key) --------------------
    def power_days(self, body):
        """Your 3 strongest days in the next 90 days for one purpose. $3 USDC."""
        return self._request("POST", "/api/v1/premium/power-days", body)

    def one_question(self, body):
        """One question read against the next 30 days. $10 USDC."""
        return self._request("POST", "/api/v1/premium/one-question", body)

    def gate_election(self, body):
        """The best moments to begin, inside a date range. $25 USDC."""
        return self._request("POST", "/api/v1/premium/gate-election", body)

    def money_career(self, body):
        """The 2nd, 8th and 10th houses read in full. $25 USDC."""
        return self._request("POST", "/api/v1/premium/money-career", body)

    def full_chart(self, body):
        """The complete chart: planets, houses, rulers, dignities, the Moon's road. $50 USDC."""
        return self._request("POST", "/api/v1/premium/full-chart", body)
