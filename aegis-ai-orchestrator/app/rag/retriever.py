import logging
from typing import List, Dict, Any, Optional
from app.rag.store import vector_store
from app.security.permissions import ROLE_COLLECTION_MAP
from app.models.schemas import SourceReference

logger = logging.getLogger(__name__)

EXCLUDED_INTERNAL_KEYWORDS = ["REPORT", "FIX", "TEST", "VERIFICATION", "SCRATCH", "STARTUP", "REST_CLIENT"]

class RAGRetriever:
    def __init__(self):
        self.store = vector_store

    def retrieve_context(
        self,
        query: str,
        user_role: str,
        top_k: int = 3
    ) -> List[SourceReference]:
        allowed_collections = ROLE_COLLECTION_MAP.get(user_role, {"aegis_public"})
        raw_results: List[SourceReference] = []

        for coll_name in allowed_collections:
            collection = self.store.get_collection(coll_name)
            if not collection:
                continue

            try:
                res = collection.query(
                    query_texts=[query],
                    n_results=top_k
                )

                if res and res.get("documents") and len(res["documents"]) > 0:
                    docs = res["documents"][0]
                    metas = res["metadatas"][0] if res.get("metadatas") else [{}] * len(docs)
                    distances = res["distances"][0] if res.get("distances") else [0.0] * len(docs)

                    for doc_text, meta, dist in zip(docs, metas, distances):
                        doc_title = meta.get("document_title", "Aegis Knowledge Base")
                        source_path = meta.get("source_path", "docs/")
                        section = meta.get("section", "General")

                        # Filter out internal developer reports and artifacts
                        upper_check = f"{doc_title} {source_path}".upper()
                        if any(kw in upper_check for kw in EXCLUDED_INTERNAL_KEYWORDS):
                            continue

                        # Convert cosine distance to relevance score (1.0 - dist)
                        relevance = round(max(0.0, 1.0 - float(dist)), 3)
                        if relevance < 0.45:
                            continue

                        # Normalize title
                        clean_title = doc_title.replace("_", " ").title()
                        if "Customer Policy" in clean_title:
                            clean_title = "Customer Policy & Claims Guide"
                        elif "Admin Operational" in clean_title:
                            clean_title = "Administrator Operational Procedures & SLA Guide"
                        elif "Dba Security" in clean_title:
                            clean_title = "DBA Security Governance & Runbooks"

                        raw_results.append(SourceReference(
                            document_id=clean_title,
                            title=clean_title,
                            source_path=source_path,
                            section=section,
                            role_visibility=meta.get("role_visibility", coll_name),
                            relevance_score=relevance,
                            snippet=doc_text[:300].strip() + ("..." if len(doc_text) > 300 else "")
                        ))
            except Exception as e:
                logger.warning(f"Error querying collection {coll_name}: {e}")

        # Deduplicate by (title, section)
        seen = set()
        unique_results = []
        raw_results.sort(key=lambda x: x.relevance_score or 0.0, reverse=True)
        for r in raw_results:
            key = (r.title, r.section)
            if key not in seen:
                seen.add(key)
                unique_results.append(r)

        return unique_results[:top_k]

rag_retriever = RAGRetriever()
