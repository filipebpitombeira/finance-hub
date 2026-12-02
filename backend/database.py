import json
import re
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import DateTime, String, func, select, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Document(Base):
    __tablename__ = "programa_financeiro_documents"

    collection: Mapped[str] = mapped_column(String(64), primary_key=True)
    document_id: Mapped[str] = mapped_column(String(255), primary_key=True)
    data: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class UpdateResult:
    def __init__(self, matched_count: int):
        self.matched_count = matched_count


class DeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count


def _json_value(document: dict[str, Any]) -> dict[str, Any]:
    return json.loads(json.dumps(document, default=str))


def _field_expression(field: str, value: Any):
    column = Document.data[field]
    if isinstance(value, bool):
        return column.as_boolean()
    if isinstance(value, int):
        return column.as_integer()
    if isinstance(value, float):
        return column.as_float()
    if isinstance(value, str):
        return column.as_string()
    return column.as_json()


def _filters(collection: str, query: dict[str, Any]):
    expressions = [Document.collection == collection]
    for field, expected in query.items():
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", field):
            raise ValueError(f"Campo de consulta inválido: {field}")
        if isinstance(expected, dict):
            for operator, value in expected.items():
                expression = _field_expression(field, value)
                if operator == "$gte":
                    expressions.append(expression >= value)
                elif operator == "$lte":
                    expressions.append(expression <= value)
                else:
                    raise ValueError(f"Operador de consulta não suportado: {operator}")
        else:
            expressions.append(_field_expression(field, expected) == expected)
    return expressions


def project(document: dict[str, Any], projection: dict[str, int] | None):
    if not projection:
        return dict(document)
    excluded = {key for key, value in projection.items() if value == 0}
    included = {key for key, value in projection.items() if value == 1}
    if included:
        return {key: document[key] for key in included if key in document}
    return {key: value for key, value in document.items() if key not in excluded}


class Cursor:
    def __init__(self, collection, query, projection):
        self.collection = collection
        self.query = query
        self.projection = projection
        self.sort_field = None
        self.sort_direction = 1
        self.skip_count = 0
        self.limit_count = None

    def sort(self, field, direction=1):
        self.sort_field = field
        self.sort_direction = direction
        return self

    def skip(self, count):
        self.skip_count = count
        return self

    def limit(self, count):
        self.limit_count = count
        return self

    async def to_list(self, length=None):
        statement = select(Document.data).where(*_filters(self.collection.name, self.query))
        if self.sort_field:
            sort_expression = Document.data[self.sort_field].as_string()
            statement = statement.order_by(sort_expression.desc() if self.sort_direction < 0 else sort_expression.asc())
        if self.skip_count:
            statement = statement.offset(self.skip_count)
        limits = [limit for limit in (self.limit_count, length) if limit is not None]
        if limits:
            statement = statement.limit(min(limits))
        async with self.collection.store.session_factory() as session:
            result = await session.execute(statement)
            return [project(row[0], self.projection) for row in result.all()]


class Collection:
    def __init__(self, store, name):
        self.store = store
        self.name = name

    async def all(self):
        async with self.store.session_factory() as session:
            result = await session.execute(select(Document.data).where(Document.collection == self.name))
            return [row[0] for row in result.all()]

    def find(self, query=None, projection=None):
        return Cursor(self, query or {}, projection)

    async def find_one(self, query, projection=None):
        documents = await self.find(query, projection).limit(1).to_list(1)
        return documents[0] if documents else None

    async def insert_one(self, document):
        document = _json_value(document)
        async with self.store.session_factory() as session:
            session.add(Document(
                collection=self.name,
                document_id=str(document["id"]),
                data=document,
                created_at=datetime.now(timezone.utc),
            ))
            await session.commit()

    async def insert_many(self, documents):
        values = [_json_value(document) for document in documents]
        if not values:
            return
        async with self.store.session_factory() as session:
            session.add_all([
                Document(
                    collection=self.name,
                    document_id=str(document["id"]),
                    data=document,
                    created_at=datetime.now(timezone.utc),
                )
                for document in values
            ])
            await session.commit()

    async def update_one(self, query, update_doc):
        async with self.store.session_factory() as session:
            statement = select(Document).where(*_filters(self.name, query)).limit(1).with_for_update()
            result = await session.execute(statement)
            row = result.scalar_one_or_none()
            if row is None:
                return UpdateResult(0)
            data = dict(row.data)
            data.update(update_doc.get("$set", {}))
            row.data = _json_value(data)
            await session.commit()
            return UpdateResult(1)

    async def replace_one(self, query, document, upsert=False):
        document = _json_value(document)
        async with self.store.session_factory() as session:
            statement = select(Document).where(*_filters(self.name, query)).limit(1).with_for_update()
            result = await session.execute(statement)
            row = result.scalar_one_or_none()
            if row is not None:
                row.document_id = str(document["id"])
                row.data = document
                await session.commit()
                return UpdateResult(1)
            if upsert:
                session.add(Document(
                    collection=self.name,
                    document_id=str(document["id"]),
                    data=document,
                    created_at=datetime.now(timezone.utc),
                ))
                await session.commit()
                return UpdateResult(1)
        return UpdateResult(0)

    async def delete_one(self, query):
        return await self.delete_many(query, many=False)

    async def delete_many(self, query, many=True):
        async with self.store.session_factory() as session:
            statement = select(Document).where(*_filters(self.name, query)).with_for_update()
            if not many:
                statement = statement.limit(1)
            result = await session.execute(statement)
            rows = result.scalars().all()
            for row in rows:
                await session.delete(row)
            if rows:
                await session.commit()
            return DeleteResult(len(rows))

    async def count_documents(self, query):
        async with self.store.session_factory() as session:
            result = await session.execute(
                select(func.count()).select_from(Document).where(*_filters(self.name, query))
            )
            return result.scalar_one()

    async def create_index(self, keys, unique=False, **kwargs):
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", self.name):
            raise ValueError(f"Coleção inválida: {self.name}")
        fields = keys if isinstance(keys, (list, tuple)) else [(keys, 1)]
        for field, direction in fields:
            if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", field):
                raise ValueError(f"Campo de índice inválido: {field}")
            index_name = f"pf_{self.name}_{field}_{'uq' if unique else 'idx'}"[:60]
            expression = f"(data ->> '{field}')"
            order = "DESC" if direction < 0 else "ASC"
            unique_sql = "UNIQUE " if unique else ""
            statement = text(
                f'CREATE {unique_sql}INDEX IF NOT EXISTS "{index_name}" '
                f'ON "{Document.__tablename__}" ({expression} {order}) '
                f"WHERE collection = '{self.name}'"
            )
            async with self.store.engine.begin() as connection:
                await connection.execute(statement)


class PostgresDocumentStore:
    def __init__(self, url: str):
        if not url.startswith("postgresql+asyncpg://"):
            raise ValueError("DATABASE_URL deve usar postgresql+asyncpg://")
        self.engine = create_async_engine(url, pool_pre_ping=True)
        self.session_factory = async_sessionmaker(self.engine, expire_on_commit=False)

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        return Collection(self, name)

    async def init(self):
        async with self.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    async def close(self):
        await self.engine.dispose()