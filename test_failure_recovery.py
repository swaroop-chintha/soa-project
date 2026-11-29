#!/usr/bin/env python3
"""
AEGIS CLAIMS SYSTEM — HIGH AVAILABILITY & FAILURE RECOVERY VERIFICATION
Validates:
1. Eureka Service Registry Health & Multi-Instance Discovery
2. Dynamic Load Balancing across Active Replicas
3. Single Replica Failover Simulation (Stopping secondary replica, verifying zero-downtime routing)
4. Graceful Replica Recovery & Re-registration
"""

import os
import sys
import time
import subprocess
import requests

EUREKA_URL = "http://localhost:9000/eureka"
GATEWAY_URL = "http://localhost:8080"

passed = 0
failed = 0

def record(name: str, status: bool, detail: str = ""):
    global passed, failed
    if status:
        passed += 1
        print(f"  [PASS] {name} - {detail}")
    else:
        failed += 1
        print(f"  [FAIL] {name} - {detail}")

print("=" * 75)
print(" STARTING PHASE G: FAILURE RECOVERY & FAULT TOLERANCE TESTING")
print("=" * 75)

# Step 1: Query Eureka Registry
r = requests.get(f"{EUREKA_URL}/apps", headers={"Accept": "application/json"})
apps_data = r.json().get("applications", {}).get("application", []) if r.status_code == 200 else []

services = {}
for app in apps_data:
    name = app.get("name")
    insts = app.get("instance", [])
    if not isinstance(insts, list):
        insts = [insts]
    services[name] = [i.get("port", {}).get("$") for i in insts]

print("\n--- 1. Service Discovery & Multi-Instance Topology ---")
for svc, ports in services.items():
    print(f"  Service: {svc:<18} Replicas: {len(ports)} (Ports: {ports})")

record("Eureka Discovery: Policy Service Multi-Instance", len(services.get("POLICY-SERVICE", [])) >= 2, f"{len(services.get('POLICY-SERVICE', []))} replicas")
record("Eureka Discovery: Claim Service Multi-Instance", len(services.get("CLAIM-SERVICE", [])) >= 3, f"{len(services.get('CLAIM-SERVICE', []))} replicas")
record("Eureka Discovery: Approval Service Multi-Instance", len(services.get("APPROVAL-SERVICE", [])) >= 2, f"{len(services.get('APPROVAL-SERVICE', []))} replicas")

# Step 2: Acquire Auth Token for Gateway Traffic
r_auth = requests.post(f"{GATEWAY_URL}/auth/login", json={"username": "user", "password": "user123"})
user_token = r_auth.json().get("token")
user_hdr = {"Authorization": f"Bearer {user_token}"}

# Step 3: Replica Failover Test on POLICY-SERVICE
print("\n--- 2. Simulated Replica Failover & Zero-Downtime Routing ---")
# Find PID of port 8088 (secondary policy instance)
lsof_out = subprocess.run(["lsof", "-t", "-i:8088"], capture_output=True, text=True)
pid_8088 = lsof_out.stdout.strip()

if pid_8088:
    print(f"  Simulating failure: Killing Policy Service replica on port 8088 (PID {pid_8088})...")
    subprocess.run(["kill", "-9", pid_8088])
    time.sleep(2)

    # Send 20 consecutive requests through API Gateway
    failures = 0
    for i in range(20):
        try:
            resp = requests.get(f"{GATEWAY_URL}/policies", headers=user_hdr, timeout=3)
            if resp.status_code != 200:
                failures += 1
        except Exception:
            failures += 1

    record("Failover Resilience: 20/20 requests served while replica 8088 was down", failures == 0, f"Failures: {failures}/20")

    # Step 4: Restart Replica on 8088
    print("  Recovering replica: Restarting Policy Service replica on port 8088...")
    jar_path = "/Users/vybhavswaroop/Desktop/SOA project/policy-service/target/policy-service-1.0.0-SNAPSHOT.jar"
    env = os.environ.copy()
    env["SERVER_PORT"] = "8088"
    env["JAVA_HOME"] = "/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home"
    proc = subprocess.Popen(
        ["/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home/bin/java", "-jar", jar_path, "--server.port=8088"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        env=env
    )
    print(f"  Spawned recovered replica process (PID {proc.pid}). Waiting for Eureka heartbeat...")
    
    # Wait for recovery
    recovered = False
    for _ in range(25):
        time.sleep(2)
        try:
            r_check = requests.get("http://localhost:8088/actuator/health", timeout=1)
            if r_check.status_code == 200:
                recovered = True
                break
        except Exception:
            pass

    record("Replica Recovery: Policy Service 8088 successfully restored", recovered, "Actuator health returned UP")
else:
    record("Failover Resilience: Secondary replica found", False, "No process found on port 8088")

print("\n" + "=" * 75)
print(f" FAILURE RECOVERY TESTING SUMMARY: {passed} PASSED, {failed} FAILED")
print("=" * 75)

if failed > 0:
    sys.exit(1)
sys.exit(0)
