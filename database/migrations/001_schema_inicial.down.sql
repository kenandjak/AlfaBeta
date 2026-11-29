-- Desfaz a migration 001

BEGIN;

DROP VIEW  IF EXISTS vw_taxa_acerto_janelas;
DROP TABLE IF EXISTS sessoes_atividade;
DROP TABLE IF EXISTS questoes;
DROP TABLE IF EXISTS atividades;
DROP TABLE IF EXISTS historico_nivel;
DROP TABLE IF EXISTS alunos;
DROP TABLE IF EXISTS professores;
DROP TABLE IF EXISTS niveis_alfabetizacao;

COMMIT;
