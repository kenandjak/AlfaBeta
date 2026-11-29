- Inicialização na raiz do projeto:

```sh
docker compose up -d
```

- Verificar:

```sh
docker ps
```

- Executar a migrations inicial:

```sh
export DATABASE_URL="postgresql://educa_user:educa_password@localhost:5436/alfabetizacao"
```

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/001_schema_inicial.sql
```

- Inserir os dados demonstrativos:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seeds/001_dados_demo.sql
```

- Acesso ao PostgreSQL:

```sh
docker exec -it alfabetizacao-db psql -U educa_user -d alfabetizacao
```

- Listar as tabelas: \dt; listar as views: \dv

- Consultar os alunos:

```sh
SELECT
    a.id,
    a.nome,
    n.nome AS nivel_atual,
    p.nome AS professor
FROM alunos a
JOIN niveis_alfabetizacao n
    ON n.id = a.nivel_atual_id
JOIN professores p
    ON p.id = a.professor_id;
```

- Consultar as atividades:

```sh
SELECT
    id,
    titulo,
    nivel_id,
    dificuldade,
    duracao_minutos
FROM atividades;
```

- Consultar a view de progresso:

```sh
SELECT *
FROM vw_taxa_acerto_janelas;
```
