# PostgreSQL

O backend usa PostgreSQL com SQLAlchemy assíncrono e JSONB. Configure `DATABASE_URL` no `backend/.env` e crie o banco indicado nessa URL antes de iniciar a API. Consulte `.env.example` para o formato da URL.

Para preservar os dados existentes no MongoDB, mantenha `MONGO_URL` e `DB_NAME` configurados e execute, dentro de `backend`, `py -3 migrate_mongodb.py`. A migração pode ser repetida; documentos com o mesmo `id` são atualizados no PostgreSQL. Após validar os dados, o MongoDB deixa de ser necessário para executar o sistema.