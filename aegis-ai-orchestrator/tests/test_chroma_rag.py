import pytest
from unittest.mock import MagicMock
from app.rag.retriever import RAGRetriever
from app.models.schemas import SourceReference

def test_rag_retriever_role_isolation():
    retriever = RAGRetriever()

    # Create mock collections
    mock_coll_customer = MagicMock()
    mock_coll_customer.query.return_value = {
        "documents": [["Customer guide snippet regarding claim deadlines."]],
        "metadatas": [[{"document_title": "Customer Policy Guide", "source_path": "docs/customer.md", "section": "Claims"}]],
        "distances": [[0.1]]  # relevance = 0.9
    }

    mock_coll_dba = MagicMock()
    mock_coll_dba.query.return_value = {
        "documents": [["DBA internal credential vault rotation instructions."]],
        "metadatas": [[{"document_title": "DBA Security Governance", "source_path": "docs/dba.md", "section": "Vault"}]],
        "distances": [[0.1]]
    }

    retriever.store = MagicMock()
    def get_collection_side_effect(name):
        if name == "aegis_customer":
            return mock_coll_customer
        elif name == "aegis_dba":
            return mock_coll_dba
        return None

    retriever.store.get_collection.side_effect = get_collection_side_effect

    # ROLE_USER should only query aegis_customer, never aegis_dba
    results = retriever.retrieve_context("How do I file a claim?", "ROLE_USER", top_k=3)
    assert len(results) >= 1
    assert any("Customer" in r.title for r in results)
    assert not any("DBA" in r.title for r in results)

def test_rag_retriever_excludes_internal_reports():
    retriever = RAGRetriever()

    mock_coll = MagicMock()
    mock_coll.query.return_value = {
        "documents": [
            [
                "Internal developer debug report on test verification.",
                "Standard insurance procedure for vehicle damage inspection."
            ]
        ],
        "metadatas": [[
            {"document_title": "PHASE_0_AUDIT_REPORT", "source_path": "reports/audit.md", "section": "Findings"},
            {"document_title": "Claims Procedure Guide", "source_path": "docs/claims.md", "section": "Inspection"}
        ]],
        "distances": [[0.1, 0.2]]
    }

    retriever.store = MagicMock()
    retriever.store.get_collection.return_value = mock_coll

    results = retriever.retrieve_context("Tell me about inspection", "ROLE_ADMIN", top_k=5)
    # The internal report should be filtered out
    assert not any("AUDIT" in r.title.upper() for r in results)
    assert not any("REPORT" in r.title.upper() for r in results)
    assert any("Claims Procedure" in r.title for r in results)

def test_rag_retriever_handles_collection_query_error():
    retriever = RAGRetriever()

    mock_coll = MagicMock()
    mock_coll.query.side_effect = Exception("Chroma index corrupted or unreachable")

    retriever.store = MagicMock()
    retriever.store.get_collection.return_value = mock_coll

    # Should gracefully catch exception and return empty list without crashing
    results = retriever.retrieve_context("Query that encounters index error", "ROLE_USER")
    assert isinstance(results, list)
    assert len(results) == 0
