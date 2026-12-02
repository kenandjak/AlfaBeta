```mermaid
erDiagram
    professores ||--o{ alunos : "acompanha"
    niveis_alfabetizacao ||--o{ alunos : "nivel atual"
    alunos ||--o{ historico_nivel : "tem"
    niveis_alfabetizacao ||--o{ historico_nivel : "anterior / novo"
    professores |o--o{ historico_nivel : "altera (manual)"
    niveis_alfabetizacao ||--o{ atividades : "classifica"
    atividades ||--|{ questoes : "contem"
    alunos ||--o{ sessoes_atividade : "realiza"
    atividades ||--o{ sessoes_atividade : "e feita em"

    niveis_alfabetizacao {
        smallint id PK "1 a 4 (ordem pedagogica)"
        text nome UK
    }
    professores {
        integer id PK
        text nome
        text email UK
        timestamptz criado_em
    }
    alunos {
        integer id PK
        integer professor_id FK
        text nome
        smallint nivel_atual_id FK
        timestamptz criado_em
    }
    historico_nivel {
        integer id PK
        integer aluno_id FK
        smallint nivel_anterior_id FK "nulo no 1o registro"
        smallint nivel_novo_id FK
        text origem "manual ou automatico"
        integer professor_id FK "obrigatorio se manual"
        timestamptz alterado_em
    }
    atividades {
        integer id PK
        smallint nivel_id FK
        text titulo
        text descricao
        smallint dificuldade "1 a 3"
        smallint duracao_minutos "3 a 7"
        boolean ativa
    }
    questoes {
        integer id PK
        integer atividade_id FK
        smallint ordem
        text enunciado
        text_array opcoes "minimo 2"
        smallint resposta_correta "posicao 1-based"
    }
    sessoes_atividade {
        integer id PK
        integer aluno_id FK
        integer atividade_id FK
        timestamptz realizada_em
        smallint total_questoes
        smallint acertos
        numeric percentual_acerto "gerado pelo banco"
    }
```
