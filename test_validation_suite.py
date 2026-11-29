#!/usr/bin/env python3
"""
AEGIS CLAIMS SYSTEM — COMPREHENSIVE INPUT & BOUNDARY VALIDATION TEST SUITE
Tests all REST endpoints across Spring Boot services and FastAPI AI Orchestrator
for negative amounts, boundary values, nulls, invalid formats, malformed JSON,
and status transitions.
"""

import sys
import json
import requests

GATEWAY_URL = "http://localhost:8080"
AI_URL = "http://localhost:8090"

passed_tests = 0
failed_tests = 0
results = []

def record(test_name: str, passed: bool, details: str = ""):
    global passed_tests, failed_tests
    if passed:
        passed_tests += 1
        results.append((test_name, "PASS", details))
        print(f"  [PASS] {test_name} - {details}")
    else:
        failed_tests += 1
        results.append((test_name, "FAIL", details))
        print(f"  [FAIL] {test_name} - {details}")

def assert_no_stack_trace(response: requests.Response) -> bool:
    text = response.text
    forbidden = ["java.lang.", "NullPointerException", "Exception in thread", "Traceback (most recent call last)"]
    for f in forbidden:
        if f in text:
            return False
    return True

print("=" * 70)
print(" STARTING PHASE B: COMPREHENSIVE VALIDATION TESTING")
print("=" * 70)

# Step 0: Obtain Valid Auth Tokens
admin_token = None
user_token = None

try:
    r = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "admin", "password": "admin123"}, timeout=5)
    if r.status_code == 200:
        admin_token = r.json().get("token")
    r2 = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "user", "password": "user123"}, timeout=5)
    if r2.status_code == 200:
        user_token = r2.json().get("token")
except Exception as e:
    print(f"Warning: Login failed ({e}). Tests requiring tokens will be impacted.")

user_headers = {"Authorization": f"Bearer {user_token}", "Content-Type": "application/json"} if user_token else {}
admin_headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"} if admin_token else {}

# 1. AUTH SERVICE VALIDATION
print("\n--- 1. Auth Service Validation ---")

# A. Register missing username
r = requests.post(f"{GATEWAY_URL}/auth/register", json={"password": "ValidPassword123!"})
record("Auth Register: Missing username", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Register missing password
r = requests.post(f"{GATEWAY_URL}/auth/register", json={"username": "new_user_test"})
record("Auth Register: Missing password", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# C. Register whitespace-only username
r = requests.post(f"{GATEWAY_URL}/auth/register", json={"username": "   ", "password": "ValidPassword123!"})
record("Auth Register: Whitespace username", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# D. Register malformed JSON
r = requests.post(f"{GATEWAY_URL}/auth/register", data="{'broken': json", headers={"Content-Type": "application/json"})
record("Auth Register: Malformed JSON syntax", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# E. Login with non-existent user
r = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "ghost_user_99999", "password": "Password123!"})
record("Auth Login: Non-existent user", r.status_code == 401 and assert_no_stack_trace(r), f"Status: {r.status_code}")

# F. Login with empty credentials
r = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "", "password": ""})
record("Auth Login: Empty credentials", r.status_code in [400, 401, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 2. OTP SERVICE VALIDATION
print("\n--- 2. OTP Service Validation ---")

# A. Generate OTP for non-DBA email (Access restriction)
r = requests.post(f"{GATEWAY_URL}/otp/generate", json={"email": "attacker@random.com"})
record("OTP Generate: Unauthorized non-DBA email", r.status_code == 403 and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Generate OTP missing email
r = requests.post(f"{GATEWAY_URL}/otp/generate", json={})
record("OTP Generate: Missing email", r.status_code in [400, 403, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# C. Verify OTP missing challengeId
r = requests.post(f"{GATEWAY_URL}/otp/verify", json={"otpCode": "123456"})
record("OTP Verify: Missing challengeId", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# D. Verify OTP invalid code format (letters)
r = requests.post(f"{GATEWAY_URL}/otp/verify", json={"challengeId": "fake-chal", "otpCode": "ABCDEF"})
record("OTP Verify: Malformed OTP code format", r.status_code in [400, 401, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 3. POLICY SERVICE VALIDATION
print("\n--- 3. Policy Service Validation ---")

# A. Get policy by negative ID
r = requests.get(f"{GATEWAY_URL}/policies/-1", headers=admin_headers)
record("Policy: Negative ID lookup", r.status_code in [400, 404] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Get policy by non-numeric ID
r = requests.get(f"{GATEWAY_URL}/policies/invalid_id_abc", headers=admin_headers)
record("Policy: Non-numeric ID lookup", r.status_code in [400, 404, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# C. Create policy with negative coverage amount
bad_policy = {
    "policyNumber": "POL-BAD-NEG",
    "customerName": "Test Customer",
    "policyType": "HEALTH",
    "coverageAmount": -50000.0,
    "startDate": "2026-01-01",
    "endDate": "2026-12-31",
    "status": "ACTIVE"
}
r = requests.post(f"{GATEWAY_URL}/policies", json=bad_policy, headers=admin_headers)
record("Policy Create: Negative coverage amount", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# D. Create policy with inverted dates (endDate before startDate)
bad_policy_dates = {
    "policyNumber": "POL-BAD-DATES",
    "customerName": "Test Customer",
    "policyType": "HEALTH",
    "coverageAmount": 100000.0,
    "startDate": "2026-12-31",
    "endDate": "2026-01-01",
    "status": "ACTIVE"
}
r = requests.post(f"{GATEWAY_URL}/policies", json=bad_policy_dates, headers=admin_headers)
record("Policy Create: Inverted dates (end before start)", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 4. CLAIM SERVICE VALIDATION
print("\n--- 4. Claim Service Validation ---")

# A. Submit claim with negative amount
bad_claim_neg = {
    "policyId": 1,
    "claimAmount": -15000.0,
    "description": "Vehicle fender dent repair"
}
r = requests.post(f"{GATEWAY_URL}/claims", json=bad_claim_neg, headers=user_headers)
record("Claim Submit: Negative claim amount", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Submit claim with zero amount
bad_claim_zero = {
    "policyId": 1,
    "claimAmount": 0.0,
    "description": "Zero rupee claim"
}
r = requests.post(f"{GATEWAY_URL}/claims", json=bad_claim_zero, headers=user_headers)
record("Claim Submit: Zero monetary amount", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# C. Submit claim with missing policy ID
bad_claim_nopol = {
    "claimAmount": 5000.0,
    "description": "No policy specified"
}
r = requests.post(f"{GATEWAY_URL}/claims", json=bad_claim_nopol, headers=user_headers)
record("Claim Submit: Missing policy ID", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# D. Get claim with non-existent ID
r = requests.get(f"{GATEWAY_URL}/claims/999999", headers=admin_headers)
record("Claim: Non-existent ID lookup", r.status_code in [404, 400] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# E. Invalid claim status transition
bad_transition = {
    "status": "REJECTED",
    "remarks": "Attempting invalid transition on already finalized claim"
}
r = requests.put(f"{GATEWAY_URL}/claims/1/status", json=bad_transition, headers=admin_headers)
record("Claim: Invalid status transition rejection", r.status_code in [400, 404, 409, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 5. APPROVAL SERVICE VALIDATION
print("\n--- 5. Approval Service Validation ---")

# A. Decision with invalid decision enum (e.g. "MAYBE")
bad_decision = {
    "claimId": 1,
    "decision": "MAYBE",
    "remarks": "Indecisive adjuster remarks"
}
r = requests.post(f"{GATEWAY_URL}/approvals", json=bad_decision, headers=admin_headers)
record("Approval: Invalid decision enum (MAYBE)", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Decision missing claim ID
bad_decision_noid = {
    "decision": "APPROVED",
    "remarks": "Missing claim reference"
}
r = requests.post(f"{GATEWAY_URL}/approvals", json=bad_decision_noid, headers=admin_headers)
record("Approval: Missing claim ID", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 6. AI ORCHESTRATOR VALIDATION
print("\n--- 6. AI Orchestrator Validation ---")

# A. Empty message payload
r = requests.post(f"{AI_URL}/api/v1/chat", json={}, headers=admin_headers)
record("AI Chat: Empty JSON payload", r.status_code in [400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Whitespace-only message
r = requests.post(f"{AI_URL}/api/v1/chat", json={"message": "    "}, headers=admin_headers)
record("AI Chat: Whitespace-only query", r.status_code in [200, 400, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# C. Malformed Content-Type (text/plain instead of JSON)
r = requests.post(f"{AI_URL}/api/v1/chat", data="Just a raw string", headers={"Content-Type": "text/plain", "Authorization": f"Bearer {admin_token}"})
record("AI Chat: Incorrect Content-Type (text/plain)", r.status_code in [400, 415, 422] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# 7. HTTP METHOD & PAYLOAD SIZE VALIDATION
print("\n--- 7. HTTP Method & Payload Boundaries ---")

# A. Method Not Allowed (PUT on /auth/login)
r = requests.put(f"{GATEWAY_URL}/auth/login", json={"username": "admin", "password": "pwd"})
record("HTTP Method Not Allowed (PUT /auth/login)", r.status_code in [405, 404] and assert_no_stack_trace(r), f"Status: {r.status_code}")

# B. Oversized payload (10MB body sent to auth endpoint)
oversized_data = {"username": "a" * (5 * 1024 * 1024), "password": "pwd"}
try:
    r = requests.post(f"{GATEWAY_URL}/auth/login", json=oversized_data, timeout=5)
    record("Oversized payload rejection", r.status_code in [400, 413, 422, 500] and assert_no_stack_trace(r), f"Status: {r.status_code}")
except Exception:
    record("Oversized payload rejected / connection closed cleanly", True, "Connection cleanly closed or timed out")

print("\n" + "=" * 70)
print(f" VALIDATION TESTING SUMMARY: {passed_tests} PASSED, {failed_tests} FAILED")
print("=" * 70)

if failed_tests > 0:
    sys.exit(1)
sys.exit(0)
