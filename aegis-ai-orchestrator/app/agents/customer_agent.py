import logging
import json
import re
from typing import Dict, Any, List
from app.mcp.server import mcp_server
from app.rag.retriever import rag_retriever
from app.models.schemas import AuthenticatedUser, SourceReference
from app.services.llm_service import llm_service
from app.agents.prompt_guidelines import SHARED_RESPONSE_GUIDELINES

logger = logging.getLogger(__name__)

CUSTOMER_SYSTEM_PROMPT = f"""You are AEGIS ASSISTANT, the dedicated insurance assistant for Aegis policyholders.
Your mission is to provide clear, empathetic, and accurate insurance guidance.

Role Style & Tone:
- Professional, reassuring, clear, and conversational.
- Explain insurance concepts in accessible, plain language without confusing jargon.
- Use numbered lists for multi-step processes or workflows.
- Use bullet points for summarizing multiple attributes or items.
- Avoid repetitive intros, meta-commentary, or excessive headings.
- NEVER include a "Sources:" or citation section in the text. Sources are returned separately via the API envelope.
{SHARED_RESPONSE_GUIDELINES}
"""

class CustomerAgent:
    def __init__(self):
        self.role = "ROLE_USER"
        self.agent_name = "AEGIS ASSISTANT"

    async def process_query(
        self,
        query: str,
        user: AuthenticatedUser,
        current_page: str = None
    ) -> Dict[str, Any]:
        query_lower = query.lower()
        tool_results = []
        tool_calls = []
        sources: List[SourceReference] = []

        # Intent Indicators
        general_claim_process_keywords = [
            "how does aegis handle", "how are claims handled", "how does aegis process",
            "claim approval process", "claim process", "claim lifecycle", "step by step",
            "how to file", "how do i file", "how are claims evaluated", "how is a claim evaluated",
            "what happens after", "explain the claim approval", "claim handling", "handling insurance claims"
        ]
        is_general_claim_process = any(kw in query_lower for kw in general_claim_process_keywords)

        personal_claim_keywords = [
            "my claim", "my claims", "my recent claim", "my recent claims",
            "status of my claim", "status of my claims", "track my claim",
            "show my claims", "show my recent claims", "view my claims",
            "what are my claims", "claims filed by me", "claims submitted by me",
            "claims on my account", "latest claim status"
        ]
        is_personal_claim = any(kw in query_lower for kw in personal_claim_keywords)

        # Check for explicit claim ID (e.g., "claim #32" or "claim 32")
        explicit_claim_id = None
        claim_match = re.search(r'claim\s*(?:#|\b)?(\d+)\b', query_lower)
        if claim_match:
            explicit_claim_id = int(claim_match.group(1))

        personal_policy_keywords = [
            "my policy", "my policies", "my active policy", "my active policies",
            "policies registered to me", "what are my active policies", "what are my policies",
            "my coverage limit", "coverage under my policy", "explain my insurance policy coverage"
        ]
        is_personal_policy = any(kw in query_lower for kw in personal_policy_keywords)

        available_policy_keywords = [
            "available policies", "new policies", "explore policies", "available insurance",
            "compare policies", "what plans", "what policies are available"
        ]
        is_available_policies = any(kw in query_lower for kw in available_policy_keywords)

        # 1. RAG retrieval for policy knowledge and general inquiries
        rag_keywords = [
            "how", "what is", "policy", "coverage", "procedure", "document", 
            "documents required", "exclude", "exclusion", "benefit", "terms", 
            "partial", "evaluate", "evaluated", "decision", "guidelines", "plans"
        ]
        if any(w in query_lower for w in rag_keywords) and not explicit_claim_id:
            sources = rag_retriever.retrieve_context(query, user.role, top_k=2)

        # 2. Strict Intent & Tool Execution
        if explicit_claim_id:
            res = await mcp_server.execute_tool(
                "get_claim_status", {"claim_id": explicit_claim_id}, user.role, user.token
            )
            tool_calls.append({"tool": "get_claim_status", "args": {"claim_id": explicit_claim_id}})
            tool_results.append({"type": "claim_status", "data": res})

            dec_res = await mcp_server.execute_tool(
                "get_claim_decision", {"claim_id": explicit_claim_id}, user.role, user.token
            )
            if dec_res.get("success"):
                tool_calls.append({"tool": "get_claim_decision", "args": {"claim_id": explicit_claim_id}})
                tool_results.append({"type": "claim_decision", "data": dec_res})

        elif is_personal_claim and not is_general_claim_process:
            res = await mcp_server.execute_tool("get_my_claims", {}, user.role, user.token)
            tool_calls.append({"tool": "get_my_claims", "args": {}})
            tool_results.append({"type": "my_claims", "data": res})

        elif is_personal_policy:
            res = await mcp_server.execute_tool("get_my_policies", {}, user.role, user.token)
            tool_calls.append({"tool": "get_my_policies", "args": {}})
            tool_results.append({"type": "my_policies", "data": res})

        elif is_available_policies:
            avail_res = await mcp_server.execute_tool("get_available_policies", {}, user.role, user.token)
            tool_calls.append({"tool": "get_available_policies", "args": {}})
            tool_results.append({"type": "available_policies", "data": avail_res})

        # 3. Grounded response formulation
        response_text = None
        if is_general_claim_process and not tool_results:
            response_text = self._synthesize_response(query, tool_results, sources, user)
        elif llm_service.is_configured:
            try:
                system_msg = CUSTOMER_SYSTEM_PROMPT + f"\nAuthenticated Policyholder: {user.username}\nRole: {user.role}"
                if sources:
                    system_msg += "\n\nRelevant Policy Knowledge:\n" + "\n".join([f"- From {s.title} ({s.section}): {s.snippet}" for s in sources])
                if tool_results:
                    system_msg += f"\n\nLive Operational Data:\n{json.dumps(tool_results, indent=2)}"

                llm_res = await llm_service.generate_chat_completion([
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": query}
                ])
                if not llm_res.get("fallback") and llm_res.get("content"):
                    # Strip any accidental LLM generated source sections
                    raw_content = llm_res["content"]
                    clean_content = re.split(r'\n(?:\*\*|#+ )?Sources?:?', raw_content, flags=re.IGNORECASE)[0].strip()
                    response_text = clean_content
            except Exception as e:
                logger.warning(f"Customer Agent LLM completion failed, falling back to deterministic synthesis: {e}")

        if not response_text:
            response_text = self._synthesize_response(query, tool_results, sources, user)

        # Final guarantee: strip any embedded Sources: blocks from the content
        clean_final_content = re.split(r'\n(?:\*\*|#+ )?Sources?:?', response_text, flags=re.IGNORECASE)[0].strip()

        return {
            "agent_name": self.agent_name,
            "role": self.role,
            "content": clean_final_content,
            "sources": sources,
            "tool_calls": tool_calls,
            "chart": None
        }

    def _synthesize_response(
        self,
        query: str,
        tool_results: List[Dict[str, Any]],
        sources: List[SourceReference],
        user: AuthenticatedUser
    ) -> str:
        lines = []
        q_lower = query.lower()

        # 1. General Claim Lifecycle Inquiry (No personal claims lookup)
        general_claim_keywords = ["how does aegis handle", "claim lifecycle", "claim process", "step by step", "claim approval process"]
        if any(kw in q_lower for kw in general_claim_keywords) and not tool_results:
            return (
                "Aegis processes all insurance claims through a transparent five-stage lifecycle:\n\n"
                "1. **Claim Submission**: You file a claim with incident details, date of loss, estimated claim amount, and supporting documentation (e.g. photos, FIR copy, or diagnostic bills).\n"
                "2. **Document & Policy Verification**: The system verifies that your policy was active at the time of the incident and checks documentation completeness within 24 hours.\n"
                "3. **Claim Evaluation**: Dedicated adjusters assess the loss against your policy coverage limit and apply statutory deductibles.\n"
                "4. **Approval or Rejection Decision**: The claim is approved, partially approved, or rejected. Every outcome includes itemized justification remarks for complete transparency.\n"
                "5. **Decision Communication & Settlement**: You are notified of the decision, and approved settlements are disbursed directly to your registered account or network provider."
            )

        # 2. General Policy Coverage & Exclusions Inquiry
        if any(w in q_lower for w in ["explain my insurance policy coverage", "policy coverage", "benefits and exclusions", "coverage, benefits"]) and not tool_results:
            return (
                "Aegis provides structured insurance coverage across four key portfolio categories:\n\n"
                "- **Comprehensive Motor Insurance**: Covers third-party liability, collision damage, natural calamities, and theft. A standard deductible of ₹5,000 applies to collision claims.\n"
                "- **Homeowners Shield**: Protects residential structures and contents against fire, burglary, earthquakes, and lightning.\n"
                "- **Family Health Protector**: Offers cashless hospitalization across network facilities, pre/post-hospitalization medical coverage, and critical illness benefits with a 1% daily room rent cap.\n"
                "- **Term Life Assurance**: High-coverage financial protection for designated nominees upon verified claim submission.\n\n"
                "Standard exclusions include pre-existing medical conditions during the waiting period, intentional damage, driving without a valid license, and unendorsed flood perils."
            )

        # 3. Organization Overview
        if "what is aegis" in q_lower or "organization" in q_lower:
            return (
                "Aegis Insurance Technologies is an InsurTech platform focused on transparent, automated, and explainable insurance lifecycle management.\n\n"
                "Core platform capabilities include:\n"
                "- **Transparent Claims**: Transparent, itemized claim adjudication with explicit deductible breakdowns.\n"
                "- **Streamlined Policies**: Accessible digital policy portfolios without hidden conditions.\n"
                "- **Role-Aware Security**: Role-based portals with multi-factor authentication for administrators and policyholders."
            )

        # 4. Live Tool Data Responses
        for tr in tool_results:
            t_type = tr.get("type")
            data_wrapper = tr.get("data", {})
            if not data_wrapper.get("success"):
                lines.append(f"Unable to retrieve records at this time: {data_wrapper.get('error', 'Service unavailable')}.")
                continue

            data = data_wrapper.get("data")
            if t_type == "my_claims":
                if not data:
                    lines.append("You currently have no submitted claims registered under your account.")
                    lines.append("\nTo submit a new claim, you can navigate to the **File a Claim** section on your portal dashboard.")
                elif isinstance(data, list):
                    lines.append(f"You have {len(data)} claim(s) on file:")
                    for c in data[:5]:
                        c_id = c.get("id")
                        amt = c.get("claimAmount", 0)
                        status = c.get("status", "SUBMITTED")
                        desc = c.get("description", "Insurance Claim")
                        lines.append(f"- **Claim #{c_id}**: ₹{amt:,.2f} — `{status}` ({desc})")
                    lines.append("\nYou can track detailed status changes or review evaluation remarks directly from your Claims dashboard.")

            elif t_type == "claim_status":
                lines.append(f"**Claim #{data.get('id')} Overview:**")
                lines.append(f"- Status: `{data.get('status')}`")
                lines.append(f"- Claim Amount: ₹{data.get('claimAmount', 0):,.2f}")
                lines.append(f"- Policy ID: #{data.get('policyId')}")
                lines.append(f"- Description: {data.get('description', 'N/A')}")

            elif t_type == "claim_decision":
                lines.append("\n**Adjudication Decision:**")
                lines.append(f"- Outcome: `{data.get('decisionType')}`")
                if data.get("approvedAmount") is not None:
                    lines.append(f"- Approved Amount: ₹{data.get('approvedAmount', 0):,.2f}")
                if data.get("deductibleApplied") is not None:
                    lines.append(f"- Deductible Applied: ₹{data.get('deductibleApplied', 0):,.2f}")
                lines.append(f"- Remarks: {data.get('explanationRemarks', 'Evaluated per policy guidelines.')}")

            elif t_type == "my_policies":
                if not data:
                    lines.append("You currently have no active policies registered under your account.")
                    lines.append("\nAegis offers comprehensive plans including Comprehensive Motor, Homeowners Shield, Family Health, and Term Life Assurance. You can explore and enroll through the Policies tab.")
                elif isinstance(data, list):
                    lines.append(f"You have {len(data)} active policy(ies) registered:")
                    for p in data:
                        lines.append(f"- **{p.get('policyNumber')}** ({p.get('policyType')}): Coverage of ₹{p.get('coverageAmount', 0):,.2f}, Status: `{p.get('status')}`")

            elif t_type == "available_policies":
                if isinstance(data, list):
                    lines.append(f"Aegis offers {len(data)} available insurance plan(s):")
                    for p in data[:5]:
                        lines.append(f"- **{p.get('policyNumber')}** ({p.get('policyType')}): Coverage up to ₹{p.get('coverageAmount', 0):,.2f} (Annual Premium: ₹{p.get('premiumAmount', 0):,.2f})")

        if lines:
            return "\n".join(lines)

        return (
            f"Hello {user.username}. I am **AEGIS ASSISTANT**, your personal insurance assistant. "
            "I can assist you with your active policies, tracking claim statuses, or explaining policy coverage terms and claim procedures. How may I help you today?"
        )

customer_agent = CustomerAgent()
