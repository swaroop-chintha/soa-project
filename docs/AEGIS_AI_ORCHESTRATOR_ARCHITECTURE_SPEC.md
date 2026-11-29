# Aegis Insurance Technologies — AI Orchestrator Architectural Specification
Document Version: 1.0.0
Classification: Technical Documentation
Prepared For: Academic Project Documentation and Software Architecture Review
Organization Type: Fictional InsurTech (Academic Project)
Status: Implemented & Integrated

## 1. Executive Summary & Problem Statement
Modern InsurTech platforms must balance customer self-service, operational efficiency for claims handlers, and strong governance. Traditional portals force users to navigate complex screens. The Aegis Role-Based AI Orchestrator provides an intelligent multi-agent conversational layer integrated with the existing Aegis Claims System.

Traditional single-persona chatbots cannot safely serve both customer claim status and DBA audit questions. The Aegis Orchestrator employs role-aware routing so that Customer (`ROLE_USER`), Administrator (`ROLE_ADMIN`), and DBA (`ROLE_DBA_ADMIN`) users each interact with a specialist agent that strictly respects their privilege boundaries.

Key Objectives:
- Role-scoped natural-language assistance for policy and claim inquiries
- Reduce time-to-information for customers and administrators
- Surface operational insights without elevating AI privileges
- Enforce strict separation of duties across agents
- Non-invasive integration with Eureka, API Gateway, and microservices
- Grounded answers via RAG over role-scoped collections
- Server-side tool authorization via Model Context Protocol (MCP)

## 2. Organization Profile, Vision & Values
Aegis Insurance Technologies is an InsurTech organization focused on transparent claims, policy clarity, and responsible AI under strict role-based controls.
- Vision: To become the most trusted digital insurance platform by combining transparent claims processes, intelligent assistance, and uncompromising governance.
- Mission: Deliver clear protection, fair claim outcomes, and role-appropriate intelligence while respecting privacy, authorization, and human accountability.
- Core Values: Transparency, Accountability, Security by Design, Customer Empathy, Continuous Improvement.

## 3. Existing System Topology & Microservices Inventory
The Aegis Claims System backend consists of 7 Spring Boot microservices registered with Eureka Discovery Server (port 9000) and fronted by Spring Cloud Gateway (port 8080):
- Eureka Server (Port 9000): Service discovery and health monitoring
- API Gateway (Port 8080): Centralized routing, rate limiting, and JWT validation
- Auth Service (Port 8084): User authentication, JWT issuance (HS512), and role management
- Policy Service (Ports 8081, 8088): Policy lifecycle, underwriting, and coverage management
- Claim Service (Ports 8082, 8085, 8086): Claims submission, validation, and tracking
- Approval Service (Ports 8083, 8087): Claims sanctioning, underwriting rules, and decision transparency
- OTP Service (Port 8089): Dedicated single-use 6-digit email OTP generation and verification for DBA MFA

## 4. Multi-Agent AI Orchestration Architecture
The Central AI Orchestrator (FastAPI + LangGraph) on port 8090 coordinates:
- Role Router: Extracts role from validated JWT and routes requests to the designated specialist agent
- Intent Classifier: Identifies user intent and maps to permitted MCP tools
- Context Manager: Combines session history, user profile, and role-filtered RAG documents
- Specialist Agents:
  1. Customer AI Assistant (`ROLE_USER`)
  2. Administrator AI Copilot (`ROLE_ADMIN`)
  3. DBA Governance Assistant (`ROLE_DBA_ADMIN`)
- MCP Tool Layer: Implements secure tool registry with server-side authorization enforcement
- RAG Subsystem: Role-scoped ChromaDB collections with Sentence Transformers embeddings
- Analytics Subsystem: Structured analytics summaries feeding frontend Recharts visualizations
- LLM Integration: OpenRouter API with streaming Server-Sent Events (SSE)

## 5. Security & Human-in-the-Loop Governance
Controls enforced across the architecture:
- Zero Client Trust: User roles are exclusively verified from HMAC-SHA512 JWT tokens
- Tool-Level Authorization: Every tool verifies the caller's role against the permission matrix
- RAG Collection Segregation: Strict filtering prevents data leakage across roles
- Human-in-the-Loop (HITL): The AI never silently approves/rejects claims, alters policy terms, or modifies database roles. All mutations flow through existing Spring Boot services with human confirmation.
- Secrets Redaction: Passwords, tokens, and database credentials are automatically redacted from logs and prompts.
