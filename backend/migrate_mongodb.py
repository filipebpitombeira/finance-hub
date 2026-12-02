import asyncio
import os

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

from database import PostgresDocumentStore

load_dotenv()

COLLECTIONS = ("users", "equipment", "warranties", "maintenance", "audit_logs", "files")


async def migrate():
    source_client = AsyncIOMotorClient(os.environ["MONGO_URL"])
    store = PostgresDocumentStore(os.environ["DATABASE_URL"])
    try:
        await store.init()
        source = source_client[os.environ["DB_NAME"]]
        for name in COLLECTIONS:
            documents = await source[name].find({}, {"_id": 0}).to_list(100000)
            migrated = 0
            for document in documents:
                if "id" not in document:
                    raise ValueError(f"Documento sem id encontrado em {name}")
                await getattr(store, name).replace_one({"id": document["id"]}, document, upsert=True)
                migrated += 1
            print(f"{name}: {migrated} documentos migrados")
    finally:
        source_client.close()
        await store.close()


if __name__ == "__main__":
    asyncio.run(migrate())