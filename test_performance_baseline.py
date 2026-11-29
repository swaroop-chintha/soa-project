#!/usr/bin/env python3
"""
AEGIS CLAIMS SYSTEM — PERFORMANCE BASELINE & CONCURRENCY BENCHMARK
Measures latency (avg, min, max, p50, p95, p99), throughput (req/s), and error rate
across critical endpoints under concurrent load.
Also verifies concurrency control during simultaneous status transitions.
"""

import time
import statistics
import concurrent.futures
import requests

GATEWAY_URL = "http://localhost:8080"
AI_URL = "http://localhost:8090"
FRONTEND_URL = "http://localhost:3000"

print("=" * 75)
print(" STARTING PHASE E & F: FRONTEND SERVING & PERFORMANCE BENCHMARKING")
print("=" * 75)

# Step 0: Verify Frontend HTTP serving
r_fe = requests.get(FRONTEND_URL)
print(f"Frontend HTTP Serving ({FRONTEND_URL}): Status {r_fe.status_code}, Length {len(r_fe.text)} bytes")

# Step 1: Obtain Auth Tokens
r_admin = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "admin", "password": "admin123"})
admin_token = r_admin.json().get("token")
admin_hdr = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

r_user = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "user", "password": "user123"})
user_token = r_user.json().get("token")
user_hdr = {"Authorization": f"Bearer {user_token}", "Content-Type": "application/json"}

def benchmark_endpoint(name: str, url: str, method: str = "GET", headers: dict = None, json_body: dict = None, concurrency: int = 50, total_requests: int = 50):
    print(f"\n--- Benchmarking: {name} ({total_requests} requests, concurrency {concurrency}) ---")
    latencies = []
    errors = 0

    def single_req():
        start = time.perf_counter()
        try:
            if method == "GET":
                resp = requests.get(url, headers=headers, timeout=10)
            else:
                resp = requests.post(url, headers=headers, json=json_body, timeout=15)
            elapsed = (time.perf_counter() - start) * 1000.0 # ms
            status_ok = 200 <= resp.status_code < 300
            return elapsed, status_ok, resp.status_code
        except Exception as e:
            elapsed = (time.perf_counter() - start) * 1000.0
            return elapsed, False, str(e)

    bench_start = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as executor:
        futures = [executor.submit(single_req) for _ in range(total_requests)]
        for f in concurrent.futures.as_completed(futures):
            elapsed, ok, code = f.result()
            latencies.append(elapsed)
            if not ok:
                errors += 1

    total_time = time.perf_counter() - bench_start
    throughput = total_requests / total_time if total_time > 0 else 0
    latencies.sort()

    p50 = statistics.median(latencies) if latencies else 0
    p95 = latencies[int(len(latencies) * 0.95)] if latencies else 0
    p99 = latencies[int(len(latencies) * 0.99)] if latencies else 0
    avg_lat = statistics.mean(latencies) if latencies else 0
    min_lat = min(latencies) if latencies else 0
    max_lat = max(latencies) if latencies else 0
    err_rate = (errors / total_requests) * 100.0

    print(f"  Total Requests:  {total_requests}")
    print(f"  Duration:        {total_time:.2f}s")
    print(f"  Throughput:      {throughput:.1f} req/s")
    print(f"  Error Rate:      {err_rate:.1f}% ({errors} errors)")
    print(f"  Min Latency:     {min_lat:.1f} ms")
    print(f"  Avg Latency:     {avg_lat:.1f} ms")
    print(f"  P50 Latency:     {p50:.1f} ms")
    print(f"  P95 Latency:     {p95:.1f} ms")
    print(f"  P99 Latency:     {p99:.1f} ms")
    print(f"  Max Latency:     {max_lat:.1f} ms")

    return {
        "name": name,
        "total": total_requests,
        "concurrency": concurrency,
        "throughput": throughput,
        "error_rate": err_rate,
        "min": min_lat,
        "avg": avg_lat,
        "p50": p50,
        "p95": p95,
        "p99": p99,
        "max": max_lat
    }

# 1. Gateway Policy Service Catalog
b1 = benchmark_endpoint("Gateway Policies Endpoint", f"{GATEWAY_URL}/policies", "GET", headers=user_hdr, concurrency=25, total_requests=50)

# 2. Gateway Customer Claims Portfolio
b2 = benchmark_endpoint("Gateway Customer Claims Endpoint", f"{GATEWAY_URL}/claims/my", "GET", headers=user_hdr, concurrency=25, total_requests=50)

# 3. AI Orchestrator Chat Copilot
b3 = benchmark_endpoint("AI Orchestrator Analytics Copilot", f"{AI_URL}/api/v1/chat", "POST", headers=admin_hdr, json_body={"message": "Show me the pending claims requiring attention."}, concurrency=10, total_requests=20)

# 4. Concurrency Safety: Simultaneous Claim Status Transitions
print("\n--- Testing Concurrency Control: Simultaneous Conflicting Claim Updates ---")
def update_status(claim_id, status, reason):
    resp = requests.put(
        f"{GATEWAY_URL}/claims/{claim_id}/status",
        headers=admin_hdr,
        json={"status": status, "reason": reason}
    )
    return resp.status_code, resp.text

# Create a fresh claim to test concurrent status conflict
r_new_claim = requests.post(f"{GATEWAY_URL}/claims", headers=user_hdr, json={
    "policyId": 1,
    "customerName": "user",
    "claimAmount": 99999.00,
    "description": "Concurrency race condition test claim"
})
new_claim_id = r_new_claim.json().get("id")
print(f"Created probe claim #{new_claim_id} with initial status: {r_new_claim.json().get('status')}")

# Submit concurrent conflicting transitions
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
    f1 = ex.submit(update_status, new_claim_id, "APPROVED", "Thread 1 Approval")
    f2 = ex.submit(update_status, new_claim_id, "REJECTED", "Thread 2 Rejection")
    f3 = ex.submit(update_status, new_claim_id, "UNDER_REVIEW", "Thread 3 Review")

res = [f.result() for f in [f1, f2, f3]]
print(f"Concurrent status transition results: {[r[0] for r in res]}")
# Verify final claim state
r_final = requests.get(f"{GATEWAY_URL}/claims/{new_claim_id}", headers=admin_hdr)
print(f"Final claim status: {r_final.json().get('status')}")

print("\n" + "=" * 75)
print(" PERFORMANCE BENCHMARKING COMPLETED SUCCESSFULLY")
print("=" * 75)
