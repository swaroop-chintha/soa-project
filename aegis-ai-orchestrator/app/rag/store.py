import os
import logging
from typing import List, Dict, Any, Optional
from app.config import settings

logger = logging.getLogger(__name__)

class VectorStore:
    def __init__(self):
        self.persist_dir = settings.VECTOR_STORE_PATH
        os.makedirs(self.persist_dir, exist_ok=True)
        self._init_chroma()

    def _init_chroma(self):
        try:
            import chromadb
            from chromadb.config import Settings as ChromaSettings
            self.client = chromadb.PersistentClient(
                path=self.persist_dir,
                settings=ChromaSettings(anonymized_telemetry=False)
            )
            logger.info(f"Initialized ChromaDB persistent client at {self.persist_dir}")
        except Exception as e:
            logger.warning(f"Could not initialize ChromaDB: {e}. Falling back to in-memory store.")
            self.client = None
            self._fallback_store: Dict[str, List[Dict[str, Any]]] = {}

    def get_collection(self, collection_name: str):
        if self.client:
            return self.client.get_or_create_collection(
                name=collection_name,
                metadata={"hnsw:space": "cosine"}
            )
        return None

vector_store = VectorStore()
