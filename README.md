# AlfaBeta (Kids Sabiá)

Sistema que busca auxiliar na alfabetização tardia de crianças.

## Estrutura

```
AlfaBeta/
├── backend/    API em Node.js + Express + TypeScript (PostgreSQL)
├── frontend/   Interface em React + Vite + TypeScript
├── database/   Migrations e seeds (dados de demonstração)
└── docker-compose.yml   Banco PostgreSQL para desenvolvimento
```

## Como rodar

### 1. Banco de dados

Na raiz do projeto:

```sh
docker compose up -d
```

Executar a migration inicial e (opcionalmente) os dados de demonstração:

```sh
export DATABASE_URL="postgresql://educa_user:educa_password@localhost:5436/alfabetizacao"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/001_schema_inicial.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seeds/001_dados_demo.sql
```

### 2. Backend

```sh
cd backend
cp .env.example .env
npm install
npm install pdfkit          # relatório em PDF
npm install -D @types/pdfkit
npm run dev      # http://localhost:3000/api/health
npm test         # testes automatizados
```

### 3. Frontend

```sh
cd frontend
npm install
npm run dev
```

Em desenvolvimento o proxy do Vite encaminha as chamadas para a API. Na publicação,
defina `VITE_API_URL` (veja `frontend/.env.example`).

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Verifica se a API está no ar |
| GET | `/api/niveis` | Lista os níveis de alfabetização |
| GET | `/api/professores` | Lista os professores |
| GET | `/api/professores/:professorId/alunos` | Alunos de um professor |
| POST | `/api/alunos/:alunoId/niveis` | Registra mudança de nível do aluno |
| GET | `/api/alunos/:alunoId/relatorio?professorId=` | Dados do relatório de progresso (JSON) |
| GET | `/api/alunos/:alunoId/relatorio.pdf?professorId=` | Relatório de progresso em PDF |

## Relatório individual de progresso em PDF

O professor escolhe um aluno e exporta um PDF com a evolução dos últimos 3 meses.

- **Dependência:** `npm install pdfkit` e `npm install -D @types/pdfkit` (dentro de `backend/`).
- **Geração:** feita com [pdfkit](https://pdfkit.org) em `backend/src/modules/relatorios/relatorios.pdf.ts`.
  A rota `relatorio.pdf` busca os dados no service e devolve o arquivo para download.
- **Desempenho:** a geração deve levar até 5 segundos (verificado em `backend/tests/relatorios.api.test.ts`).
- **Só dados do aluno selecionado:** o service confere que o aluno pertence ao professor e
  filtra todo o histórico pelo id do aluno.
- **Acessibilidade:**
  - o gráfico tem forma **e** cor por nível (nunca só cor);
  - o PDF traz a "Descrição do gráfico em texto", com todos os pontos do gráfico;
  - as cores de texto mantêm contraste alto sobre o fundo;
  - linguagem clara e objetiva.
- **Recursos do PDF** (em `backend/assets/`):
  - `logo.png`: logo do Kids Sabiá
  - `fonts/Poppins-Regular.ttf` e `fonts/Poppins-Bold.ttf`: fonte do relatório
    (licença SIL Open Font License).

Se trocar a logo no frontend, copie o novo arquivo também para `backend/assets/logo.png`.

## Licença

Veja o arquivo [LICENSE](LICENSE).