// Em desenvolvimento, o Vite encaminha /api para o backend (vite.config.ts).
// Em produção, VITE_API_URL aponta para a API publicada na Render.
const urlBase = import.meta.env.VITE_API_URL ?? "";

const MENSAGEM_PADRAO =
  "Não foi possível concluir. Tente novamente em instantes.";
const MENSAGEM_SEM_CONEXAO =
  "Não conseguimos falar com o servidor. Confira sua internet e tente de novo.";

export interface Nivel {
  id: number;
  nome: string;
}

export interface Professor {
  id: number;
  nome: string;
}

export interface Aluno {
  id: number;
  nome: string;
  nivelAtual: Nivel;
}

async function pedir<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${urlBase}${caminho}`, opcoes);
  } catch {
    throw new Error(MENSAGEM_SEM_CONEXAO);
  }

  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => null);
    throw new Error(erro?.mensagem ?? MENSAGEM_PADRAO);
  }
  return resposta.json();
}

export function buscarNiveis() {
  return pedir<Nivel[]>("/api/niveis");
}

export function buscarProfessores() {
  return pedir<Professor[]>("/api/professores");
}

export function buscarAlunosDoProfessor(professorId: number) {
  return pedir<Aluno[]>(`/api/professores/${professorId}/alunos`);
}

export function registrarNivel(
  alunoId: number,
  professorId: number,
  nivelId: number,
) {
  return pedir(`/api/alunos/${alunoId}/niveis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ professorId, nivelId }),
  });
}

export interface MudancaDeNivel {
  dataTexto: string;
  de: Nivel;
  para: Nivel;
  tipo: "Avanço" | "Retrocesso";
}

export interface PontoDoGrafico {
  data: string;
  dataTexto: string;
  nivel: Nivel;
  rotulo: string;
}

export interface RelatorioProgresso {
  aluno: { id: number; nome: string };
  professor: { nome: string };
  geradoEmTexto: string;
  periodo: {
    inicio: string;
    fim: string;
    inicioTexto: string;
    fimTexto: string;
  };
  niveis: Nivel[];
  nivelInicial: Nivel;
  nivelAtual: Nivel;
  variacao: number;
  mudancas: MudancaDeNivel[];
  pontos: PontoDoGrafico[];
  resumo: string;
  alternativaTextual: string;
}

export function buscarRelatorio(alunoId: number, professorId: number) {
  return pedir<RelatorioProgresso>(
    `/api/alunos/${alunoId}/relatorio?professorId=${professorId}`,
  );
}

export interface ProgressoDoAluno {
  alunoId: number;
  houveProgresso: boolean;
  motivos: ("subiu_de_nivel" | "ganho_de_acerto")[];
  mudouDeNivel: boolean;
  taxaUltimos7Dias: number | null;
  taxa7DiasAnteriores: number | null;
  ganhoPontos: number | null;
  limiarGanhoPontos: number;
  janelaDias: number;
  resumo: string;
}

export function buscarProgresso(alunoId: number, professorId: number) {
  return pedir<ProgressoDoAluno>(
    `/api/alunos/${alunoId}/progresso?professorId=${professorId}`,
  );
}

export interface Atividade {
  id: number;
  nivelId: number;
  titulo: string;
  descricao: string | null;
  dificuldade: number;
  duracaoMinutos: number;
}

export interface Questao {
  id: number;
  ordem: number;
  enunciado: string;
  opcoes: string[];
}

export interface AtividadeComQuestoes extends Atividade {
  questoes: Questao[];
}

export interface RespostaDaQuestao {
  questaoId: number;
  opcaoEscolhida: number; // posição da opção, começando em 1
}

export interface ResultadoDaSessao {
  sessaoId: number;
  totalQuestoes: number;
  acertos: number;
  percentualAcerto: number;
  estrelas: number;
  mensagem: string;
  resultados: {
    questaoId: number;
    opcaoEscolhida: number;
    respostaCorreta: number;
    acertou: boolean;
  }[];
}

export function buscarAtividades(nivelId: number) {
  return pedir<Atividade[]>(`/api/atividades?nivelId=${nivelId}`);
}

export function buscarAtividade(atividadeId: number) {
  return pedir<AtividadeComQuestoes>(`/api/atividades/${atividadeId}`);
}

export interface ProximaAtividade {
  atividade: Atividade;
  dificuldadeAnterior: number | null;
  dificuldadeCalculada: number;
  ultimoPercentualAcerto: number | null;
  motivo: "sem_historico" | "acerto_alto" | "acerto_medio" | "acerto_baixo";
  mensagem: string;
}

// US05: atividade sugerida com a dificuldade ajustada pelo último desempenho do aluno.
export function buscarProximaAtividade(alunoId: number, professorId: number) {
  return pedir<ProximaAtividade>(
    `/api/alunos/${alunoId}/proxima-atividade?professorId=${professorId}`,
  );
}

export function enviarRespostas(
  alunoId: number,
  professorId: number,
  atividadeId: number,
  respostas: RespostaDaQuestao[],
) {
  return pedir<ResultadoDaSessao>(`/api/alunos/${alunoId}/sessoes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ professorId, atividadeId, respostas }),
  });
}

// Baixa o PDF como arquivo. Erros da API (403, 404...) chegam como mensagem em JSON.
export async function baixarRelatorioPdf(alunoId: number, professorId: number) {
  let resposta: Response;
  try {
    resposta = await fetch(
      `${urlBase}/api/alunos/${alunoId}/relatorio.pdf?professorId=${professorId}`,
    );
  } catch {
    throw new Error(MENSAGEM_SEM_CONEXAO);
  }
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => null);
    throw new Error(erro?.mensagem ?? MENSAGEM_PADRAO);
  }
  const nome = /filename="([^"]+)"/.exec(
    resposta.headers.get("Content-Disposition") ?? "",
  )?.[1];
  return {
    arquivo: await resposta.blob(),
    nome: nome ?? "relatorio-progresso.pdf",
  };
}
