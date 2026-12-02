import asyncio
import os
import uuid

import pytest

from database import PostgresDocumentStore


def test_postgres_document_store_crud_and_filters():
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        pytest.skip("Configure DATABASE_URL para executar o teste de integração PostgreSQL")

    async def exercise_store():
        collection_name = f"test_{uuid.uuid4().hex}"
        store = PostgresDocumentStore(database_url)
        collection = getattr(store, collection_name)
        try:
            await store.init()
            await collection.insert_one({"id": "one", "created_at": "2026-01-01", "active": True})
            await collection.insert_one({"id": "two", "created_at": "2026-02-01", "active": False})

            assert await collection.count_documents({"active": True}) == 1
            assert await collection.count_documents({"created_at": {"$gte": "2026-01-15", "$lte": "2026-12-31"}}) == 1
            documents = await collection.find({}, {"_id": 0}).sort("created_at", -1).to_list(2)
            assert [document["id"] for document in documents] == ["two", "one"]

            updated = await collection.update_one({"id": "one"}, {"$set": {"active": False}})
            assert updated.matched_count == 1
            assert await collection.count_documents({"active": False}) == 2
            deleted = await collection.delete_many({"active": False})
            assert deleted.deleted_count == 2
            assert await collection.count_documents({}) == 0
        finally:
            await collection.delete_many({})
            await store.close()

    asyncio.run(exercise_store())