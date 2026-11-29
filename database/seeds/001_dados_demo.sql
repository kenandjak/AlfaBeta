-- Dados fictícios para demonstração do protótipo (nenhum dado real de criança).
-- Rodar depois da migration, em um banco com as tabelas vazias
-- Cenários cobertos (cada aluno exercita uma regra):
--   Ana Beatriz  nível 2  subiu de nível há 3 dias        -> progresso por NÍVEL (US07)
--   Bruno        nível 1  taxa de acerto subiu bastante   -> progresso por ACERTO (US07)
--                          última sessão 100%             -> dificuldade SOBE (US05)
--   Carla        nível 3  taxa caiu, sem mudar de nível   -> SEM progresso (US07)
--                          última sessão 33%              -> dificuldade DESCE (US05)
--   Davi         nível 2  estável                         -> SEM progresso (US07)
--                          última sessão 67%              -> dificuldade MANTÉM (US05)
--   Eduarda      nível 1  aluna nova, sem sessões         -> estado "lista vazia"

BEGIN;

-- Professores (ids 1 e 2) e alunos (ids 1 a 5)
INSERT INTO professores (id, nome, email) VALUES
    (1, 'Mariana Souza', 'mariana.souza@exemplo.edu.br'),
    (2, 'Carlos Lima',   'carlos.lima@exemplo.edu.br');

INSERT INTO alunos (id, professor_id, nome, nivel_atual_id) VALUES
    (1, 1, 'Ana Beatriz', 2),
    (2, 1, 'Bruno',       1),
    (3, 2, 'Carla',       3),
    (4, 2, 'Davi',        2),
    (5, 1, 'Eduarda',     1);

-- Histórico de nível (US01). O último registro de cada aluno bate com
-- alunos.nivel_atual_id. O primeiro tem nivel_anterior_id NULL.
INSERT INTO historico_nivel (aluno_id, nivel_anterior_id, nivel_novo_id, origem, professor_id, alterado_em) VALUES
    (1, NULL, 1, 'manual', 1, now() - interval '40 days'),
    (1, 1,    2, 'manual', 1, now() - interval '3 days'),
    (2, NULL, 1, 'manual', 1, now() - interval '60 days'),
    (3, NULL, 1, 'manual', 2, now() - interval '90 days'),
    (3, 1,    2, 'manual', 2, now() - interval '60 days'),
    (3, 2,    3, 'manual', 2, now() - interval '45 days'),
    (4, NULL, 2, 'manual', 2, now() - interval '30 days'),
    (5, NULL, 1, 'manual', 1, now() - interval '2 days');

-- Atividades (US04): 3 por nível, uma para cada dificuldade (1 a 3).
-- ids 1-3 nível 1 | 4-6 nível 2 | 7-9 nível 3 | 10-12 nível 4
INSERT INTO atividades (id, nivel_id, titulo, descricao, dificuldade, duracao_minutos) VALUES
    (1,  1, 'Qual é a primeira letra?',  'Reconhecer a letra inicial de palavras do dia a dia',   1, 3),
    (2,  1, 'Mesma letra do começo',     'Achar a palavra que começa com a mesma letra',          2, 4),
    (3,  1, 'Letra que faltou',          'Completar a palavra com a letra que está faltando',     3, 5),
    (4,  2, 'Sílaba inicial',            'Identificar a sílaba com que a palavra começa',         1, 3),
    (5,  2, 'Complete a sílaba',         'Escolher a sílaba que completa a palavra',              2, 4),
    (6,  2, 'Quantas sílabas?',          'Contar as sílabas de palavras curtas e longas',         3, 5),
    (7,  3, 'Junte as sílabas',          'Formar palavras juntando duas sílabas',                 1, 4),
    (8,  3, 'Qual está escrita certa?',  'Reconhecer a escrita correta da palavra',               2, 5),
    (9,  3, 'Ordene as sílabas',         'Colocar as sílabas na ordem para formar a palavra',     3, 6),
    (10, 4, 'Complete a frase',          'Escolher a palavra que completa a frase',               1, 4),
    (11, 4, 'Qual frase faz sentido?',   'Reconhecer a frase escrita na ordem certa',             2, 5),
    (12, 4, 'Leia e responda',           'Ler um pequeno texto e responder uma pergunta',         3, 7);

-- Questões: 3 por atividade (36 no total). resposta_correta é a posição (1-based)
-- da opção certa dentro do array opcoes.
INSERT INTO questoes (atividade_id, ordem, enunciado, opcoes, resposta_correta) VALUES
    -- Nível 1 · Pré-silábico
    (1, 1, 'Qual é a primeira letra de BOLA?',  ARRAY['B','L','A'], 1),
    (1, 2, 'Qual é a primeira letra de CASA?',  ARRAY['S','C','A'], 2),
    (1, 3, 'Qual é a primeira letra de DEDO?',  ARRAY['E','O','D'], 3),

    (2, 1, 'Qual palavra começa com a mesma letra de MALA?', ARRAY['MESA','SAPO','PATO'],     1),
    (2, 2, 'Qual palavra começa com a mesma letra de FADA?', ARRAY['BOLO','FACA','DADO'],     2),
    (2, 3, 'Qual palavra começa com a mesma letra de TATU?', ARRAY['RATO','LUA','TIJOLO'],    3),

    (3, 1, 'Qual letra completa _ATO? (o animal que mia)',        ARRAY['P','G','R'], 2),
    (3, 2, 'Qual letra completa _APO? (o bicho que pula na lagoa)', ARRAY['S','C','T'], 1),
    (3, 3, 'Qual letra completa _UA? (brilha no céu à noite)',     ARRAY['S','M','L'], 3),

    -- Nível 2 · Silábico
    (4, 1, 'Qual sílaba começa a palavra BOLA?', ARRAY['BO','LA','BA'], 1),
    (4, 2, 'Qual sílaba começa a palavra MESA?', ARRAY['SA','ME','MA'], 2),
    (4, 3, 'Qual sílaba começa a palavra SAPO?', ARRAY['PO','SO','SA'], 3),

    (5, 1, 'Qual sílaba completa CA__? (é onde moramos)',    ARRAY['SA','ZA','SO'],  1),
    (5, 2, 'Qual sílaba completa PA__? (ave que nada)',      ARRAY['TI','TO','DO'],  2),
    (5, 3, 'Qual sílaba completa FA__? (serve para cortar)', ARRAY['GA','QUE','CA'], 3),

    (6, 1, 'Quantas sílabas tem a palavra BOLA?',       ARRAY['1','2','3'], 2),
    (6, 2, 'Quantas sílabas tem a palavra BORBOLETA?',  ARRAY['2','3','4'], 3),
    (6, 3, 'Quantas sílabas tem a palavra SAPATO?',     ARRAY['3','4','2'], 1),

    -- Nível 3 · Silábico-alfabético
    (7, 1, 'Junte BO + LA. Que palavra forma?', ARRAY['BOLA','BOLO','BALA'], 1),
    (7, 2, 'Junte CA + MA. Que palavra forma?', ARRAY['MACA','CAMA','CAMO'], 2),
    (7, 3, 'Junte PA + TO. Que palavra forma?', ARRAY['PATA','TAPO','PATO'], 3),

    (8, 1, 'Qual palavra está escrita certa?', ARRAY['GATU','GATO','CATO'],              2),
    (8, 2, 'Qual palavra está escrita certa?', ARRAY['JANELA','GANELA','JANERA'],        1),
    (8, 3, 'Qual palavra está escrita certa?', ARRAY['CAXORRO','CACHORO','CACHORRO'],    3),

    (9, 1, 'Ordene as sílabas LA, NE, JA. Que palavra forma?', ARRAY['LANEJA','JANELA','NEJALA'],   2),
    (9, 2, 'Ordene as sílabas PA, TO, SA. Que palavra forma?', ARRAY['SAPATO','PATOSA','TOPASA'],   1),
    (9, 3, 'Ordene as sílabas LA, CHI, MO. Que palavra forma?', ARRAY['LAMOCHI','CHIMOLA','MOCHILA'], 3),

    -- Nível 4 · Alfabético
    (10, 1, 'O gato bebe ___.',        ARRAY['leite','pedra','sapato'], 1),
    (10, 2, 'A menina lê um ___.',     ARRAY['rio','livro','pé'],       2),
    (10, 3, 'O sol brilha no ___.',    ARRAY['chão','prato','céu'],     3),

    (11, 1, 'Qual frase faz sentido?', ARRAY['O peixe nada no rio.','O rio nada no peixe.','Nada peixe o rio no.'],         1),
    (11, 2, 'Qual frase faz sentido?', ARRAY['A bola chutou o menino.','O menino chutou a bola.','Bola a chutou menino o.'], 2),
    (11, 3, 'Qual frase faz sentido?', ARRAY['Molha rua a chuva a.','A rua molha a chuva.','A chuva molha a rua.'],          3),

    (12, 1, 'Ana tem um cachorro chamado Bob. Bob gosta de correr no parque. Quem gosta de correr no parque?',
            ARRAY['Ana','Bob','O parque'], 2),
    (12, 2, 'Pedro comprou três maçãs e duas peras. Quantas frutas Pedro comprou?',
            ARRAY['3','2','5'], 3),
    (12, 3, 'Lia guardou os livros na mochila. Onde Lia guardou os livros?',
            ARRAY['Na mochila','Na mesa','No parque'], 1);

-- Sessões de atividade (US05 e US07). Todas com 3 questões, então o percentual
-- só assume 0, 33.33, 66.67 ou 100. Janelas: "últimos 7 dias" = 0 a 7 dias atrás;
-- "7 dias anteriores" = 7 a 14 dias atrás.
INSERT INTO sessoes_atividade (aluno_id, atividade_id, realizada_em, total_questoes, acertos) VALUES
    -- Ana Beatriz: taxa estável (67%), mas mudou de nível há 3 dias
    (1, 1, now() - interval '12 days', 3, 2),
    (1, 1, now() - interval '10 days', 3, 2),
    (1, 4, now() - interval '2 days',  3, 2),
    (1, 4, now() - interval '1 day',   3, 2),   -- última: 67% -> mantém

    -- Bruno: taxa anterior ~44%, recente ~78% (ganho de ~33 pontos); última 100%
    (2, 1, now() - interval '13 days', 3, 1),
    (2, 1, now() - interval '11 days', 3, 2),
    (2, 1, now() - interval '9 days',  3, 1),
    (2, 1, now() - interval '6 days',  3, 2),
    (2, 1, now() - interval '4 days',  3, 2),
    (2, 1, now() - interval '1 day',   3, 3),   -- última: 100% -> dificuldade sobe

    -- Carla: taxa anterior 50%, recente ~44%; última 33% na dificuldade 2
    (3, 8, now() - interval '12 days', 3, 2),
    (3, 8, now() - interval '9 days',  3, 1),
    (3, 8, now() - interval '5 days',  3, 1),
    (3, 8, now() - interval '3 days',  3, 2),
    (3, 8, now() - interval '1 day',   3, 1),   -- última: 33% -> dificuldade desce

    -- Davi: taxa estável (67%) nas duas janelas; última 67% na dificuldade 2
    (4, 4, now() - interval '12 days', 3, 2),
    (4, 4, now() - interval '9 days',  3, 2),
    (4, 4, now() - interval '8 days',  3, 2),
    (4, 4, now() - interval '6 days',  3, 2),
    (4, 4, now() - interval '4 days',  3, 2),
    (4, 5, now() - interval '1 day',   3, 2);   -- última: 67% -> mantém

-- Eduarda (aluna 5) não tem sessões de propósito.

-- Como os ids foram inseridos explicitamente, avança as sequências para que os
-- próximos INSERTs feitos pela API não colidam com os ids do seed.
SELECT setval(pg_get_serial_sequence('professores',        'id'), (SELECT max(id) FROM professores));
SELECT setval(pg_get_serial_sequence('alunos',             'id'), (SELECT max(id) FROM alunos));
SELECT setval(pg_get_serial_sequence('historico_nivel',    'id'), (SELECT max(id) FROM historico_nivel));
SELECT setval(pg_get_serial_sequence('atividades',         'id'), (SELECT max(id) FROM atividades));
SELECT setval(pg_get_serial_sequence('questoes',           'id'), (SELECT max(id) FROM questoes));
SELECT setval(pg_get_serial_sequence('sessoes_atividade',  'id'), (SELECT max(id) FROM sessoes_atividade));

COMMIT;
