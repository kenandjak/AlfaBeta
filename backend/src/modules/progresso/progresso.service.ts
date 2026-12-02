import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import type {
  MotivoDeProgresso,
  MudancaDeNivelRecente,
  ProgressoDoAluno,
  ProgressoRepository,
  SessaoRecente,
} from "./progresso.tipos.js";

// ---- A DEFINIÇÃO DE PROGRESSO (US07) FICA TODA AQUI, EM UM ÚNICO LUGAR ----
// Houve progresso se, na janela de 7 dias:
//   (a) o aluno SUBIU de nível; ou
//   (b) a taxa média de acerto dos últimos 7 dias superou a dos 7 dias anteriores
//       em pelo menos 15 PONTOS PERCENTUAIS (ex.: de 50% para 65%).
export const JANELA_DIAS = 7;
export const LIMIAR_GANHO_PONTOS = 15;

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const STATUS_NAO_ENCONTRADO = 404;
const STATUS_SEM_PERMISSAO = 403;

export interface PedidoDeProgresso {
  alunoId: number;
  professorId: number;
  agora?: Date; // só para testes
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function media(sessoes: SessaoRecente[]): number | null {
  if (sessoes.length === 0) return null;
  const soma = sessoes.reduce((total, sessao) => total + sessao.percentualAcerto, 0);
  return arredondar(soma / sessoes.length);
}

function formatarPontos(valor: number): string {
  return String(arredondar(valor)).replace(".", ",");
}

export class ProgressoService {
  private readonly repositorio: ProgressoRepository;

  constructor(repositorio: ProgressoRepository) {
    this.repositorio = repositorio;
  }

  async calcularProgresso(pedido: PedidoDeProgresso): Promise<ProgressoDoAluno> {
    const agora = pedido.agora ?? new Date();

    const aluno = await this.repositorio.buscarAluno(pedido.alunoId);
    if (!aluno) {
      throw new ErroDeNegocio("Aluno não encontrado.", STATUS_NAO_ENCONTRADO);
    }
    if (aluno.professorId !== pedido.professorId) {
      throw new ErroDeNegocio("Este aluno não é acompanhado por este professor.", STATUS_SEM_PERMISSAO);
    }

    const inicioRecente = new Date(agora.getTime() - JANELA_DIAS * MS_POR_DIA);
    const inicioAnterior = new Date(agora.getTime() - 2 * JANELA_DIAS * MS_POR_DIA);

    // Só dados DESTE aluno: as duas consultas são filtradas por aluno.id.
    const [sessoes, mudancas] = await Promise.all([
      this.repositorio.listarSessoesDesde(aluno.id, inicioAnterior),
      this.repositorio.listarMudancasDeNivelDesde(aluno.id, inicioRecente),
    ]);

    const recentes = sessoes.filter((s) => {
      const quando = new Date(s.realizadaEm);
      return quando > inicioRecente && quando <= agora;
    });
    const anteriores = sessoes.filter((s) => {
      const quando = new Date(s.realizadaEm);
      return quando > inicioAnterior && quando <= inicioRecente;
    });

    const taxaRecente = media(recentes);
    const taxaAnterior = media(anteriores);
    const ganhoPontos =
      taxaRecente !== null && taxaAnterior !== null ? arredondar(taxaRecente - taxaAnterior) : null;

    const mudouDeNivel = mudancas.some((m) => subiuDeNivel(m, inicioRecente, agora));

    const motivos: MotivoDeProgresso[] = [];
    if (mudouDeNivel) motivos.push("subiu_de_nivel");
    if (ganhoPontos !== null && ganhoPontos >= LIMIAR_GANHO_PONTOS) motivos.push("ganho_de_acerto");

    return {
      alunoId: aluno.id,
      houveProgresso: motivos.length > 0,
      motivos,
      mudouDeNivel,
      taxaUltimos7Dias: taxaRecente,
      taxa7DiasAnteriores: taxaAnterior,
      ganhoPontos,
      limiarGanhoPontos: LIMIAR_GANHO_PONTOS,
      janelaDias: JANELA_DIAS,
      resumo: escreverResumo(aluno.nome, motivos, taxaRecente, taxaAnterior, ganhoPontos),
      calculadoEm: agora.toISOString(),
    };
  }
}

// Subir = o novo nível é maior que o anterior. O primeiro registro do aluno
// (nivelAnteriorId nulo) é um ponto de partida, não uma subida.
function subiuDeNivel(mudanca: MudancaDeNivelRecente, inicio: Date, fim: Date): boolean {
  const quando = new Date(mudanca.alteradoEm);
  return (
    quando > inicio &&
    quando <= fim &&
    mudanca.nivelAnteriorId !== null &&
    mudanca.nivelNovoId > mudanca.nivelAnteriorId
  );
}

function escreverResumo(
  nome: string,
  motivos: MotivoDeProgresso[],
  taxaRecente: number | null,
  taxaAnterior: number | null,
  ganhoPontos: number | null,
): string {
  const partes: string[] = [];
  if (motivos.includes("subiu_de_nivel")) {
    partes.push("subiu de nível de alfabetização nos últimos 7 dias");
  }
  if (motivos.includes("ganho_de_acerto") && ganhoPontos !== null) {
    partes.push(
      `aumentou a taxa de acerto em ${formatarPontos(ganhoPontos)} pontos percentuais em relação aos 7 dias anteriores`,
    );
  }
  if (partes.length > 0) {
    return `${nome} teve progresso: ${partes.join(" e ")}.`;
  }

  if (taxaRecente === null) {
    return `${nome} não fez atividades nos últimos 7 dias. Ainda não é possível avaliar o progresso.`;
  }
  if (taxaAnterior === null) {
    return `${nome} ainda não tem atividades nos 7 dias anteriores para comparação. Sem avanço de nível nos últimos 7 dias.`;
  }
  return `${nome} não teve progresso nos últimos 7 dias: a taxa de acerto variou ${formatarPontos(ganhoPontos ?? 0)} pontos percentuais (o progresso exige pelo menos ${LIMIAR_GANHO_PONTOS}) e o nível não subiu.`;
}
