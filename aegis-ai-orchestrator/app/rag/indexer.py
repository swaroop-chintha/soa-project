import os
import glob
import hashlib
import logging
from typing import List, Dict, Any
from app.rag.store import vector_store

logger = logging.getLogger(__name__)

# Exclude internal testing, review, and developer scratch files from customer-facing knowledge bases
EXCLUDED_PATTERNS = [
    "REPORT", "FIX", "VERIFICATION", "REVIEW", "STARTUP", 
    "REST_CLIENT", "SCRATCH", "TEST", "STATUS", "DOCKER"
]

CANONICAL_DOC_TITLES = {
    "CUSTOMER_POLICY_AND_CLAIMS_GUIDE.md": "Customer Policy & Claims Guide",
    "ADMIN_OPERATIONAL_PROCEDURES_AND_SLA.md": "Administrator Operational Procedures & SLA Guide",
    "DBA_SECURITY_GOVERNANCE_AND_RUNBOOKS.md": "DBA Security Governance & Runbooks",
    "AEGIS_AI_ORCHESTRATOR_ARCHITECTURE_SPEC.md": "Aegis AI Architecture Specification",
    "architecture.md": "Aegis Platform Architecture"
}

def is_excluded_document(filename: str) -> bool:
    upper = filename.upper()
    return any(p in upper for p in EXCLUDED_PATTERNS)

def determine_collection(filename: str) -> str:
    name_upper = filename.upper()
    if "CUSTOMER" in name_upper or "POLICY" in name_upper:
        return "aegis_customer"
    elif "ADMIN" in name_upper or "SLA" in name_upper:
        return "aegis_admin"
    elif "DBA" in name_upper or "GOVERNANCE" in name_upper or "SECURITY" in name_upper:
        return "aegis_dba"
    return "aegis_public"

def compute_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()

def chunk_markdown(content: str, max_chunk_size: int = 1000) -> List[Dict[str, Any]]:
    chunks = []
    current_section = "General Overview"
    buffer = []
    current_size = 0

    lines = content.split("\n")
    for line in lines:
        if line.startswith("#"):
            if buffer:
                chunk_text = "\n".join(buffer).strip()
                if len(chunk_text) > 40:
                    chunks.append({"section": current_section, "text": chunk_text})
                buffer = []
                current_size = 0
            current_section = line.strip("# \t\r")
        
        buffer.append(line)
        current_size += len(line)

        if current_size >= max_chunk_size:
            chunk_text = "\n".join(buffer).strip()
            if len(chunk_text) > 40:
                chunks.append({"section": current_section, "text": chunk_text})
            buffer = []
            current_size = 0

    if buffer:
        chunk_text = "\n".join(buffer).strip()
        if len(chunk_text) > 40:
            chunks.append({"section": current_section, "text": chunk_text})

    return chunks

def index_all_documentation(docs_dir: str = "../") -> Dict[str, Any]:
    """Scans and indexes authoritative markdown documentation into ChromaDB."""
    # Priority on docs/ directory; only index curated documentation
    candidate_files = glob.glob(os.path.join(docs_dir, "docs", "*.md"))
    if not candidate_files:
        candidate_files = glob.glob(os.path.join(docs_dir, "*.md"))
    else:
        # Also include platform architecture if present
        arch_file = os.path.join(docs_dir, "docs", "architecture.md")
        if os.path.exists(arch_file) and arch_file not in candidate_files:
            candidate_files.append(arch_file)

    total_indexed = 0
    stats = {}

    for file_path in candidate_files:
        filename = os.path.basename(file_path)
        if is_excluded_document(filename):
            logger.info(f"Skipping internal non-knowledge document: {filename}")
            continue

        collection_name = determine_collection(filename)
        doc_title = CANONICAL_DOC_TITLES.get(filename, filename.replace(".md", "").replace("_", " ").title())
        
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()

            chunks = chunk_markdown(content)
            if not chunks:
                continue

            collection = vector_store.get_collection(collection_name)
            if not collection:
                continue

            ids = []
            documents = []
            metadatas = []

            for i, chunk in enumerate(chunks):
                chunk_id = f"{filename}_{i}_{compute_hash(chunk['text'])[:8]}"
                ids.append(chunk_id)
                documents.append(chunk['text'])
                metadatas.append({
                    "document_title": doc_title,
                    "source_path": f"docs/{filename}",
                    "section": chunk["section"],
                    "role_visibility": collection_name,
                    "chunk_index": i
                })

            collection.upsert(
                ids=ids,
                documents=documents,
                metadatas=metadatas
            )

            total_indexed += len(chunks)
            stats[collection_name] = stats.get(collection_name, 0) + len(chunks)
            logger.info(f"Indexed {len(chunks)} chunks from {filename} -> {collection_name}")
        except Exception as e:
            logger.error(f"Failed to index {file_path}: {e}")

    return {
        "status": "SUCCESS",
        "total_chunks_indexed": total_indexed,
        "collections": stats
    }
