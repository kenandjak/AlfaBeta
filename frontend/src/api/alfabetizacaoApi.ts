// Em desenvolvimento, o Vite encaminha /api para o backend (vite.config.ts).
// Em produção, VITE_API_URL aponta para a API publicada na Render.
const urlBase = import.meta.env.VITE_API_URL ?? ''

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente novamente em instantes.'
const MENSAGEM_SEM_CONEXAO =
  'Não conseguimos falar com o servidor. Confira sua internet e tente de novo.'

export interface Nivel {
  id: number
  nome: string
}

export interface Professor {
  id: number
  nome: string
}

export interface Aluno {
  id: number
  nome: string
  nivelAtual: Nivel
}

async function pedir<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(`${urlBase}${caminho}`, opcoes)
  } catch {
    throw new Error(MENSAGEM_SEM_CONEXAO)
  }

  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => null)
    throw new Error(erro?.mensagem ?? MENSAGEM_PADRAO)
  }
  return resposta.json()
}

export function buscarNiveis() {
  return pedir<Nivel[]>('/api/niveis')
}

export function buscarProfessores() {
  return pedir<Professor[]>('/api/professores')
}

export function buscarAlunosDoProfessor(professorId: number) {
  return pedir<Aluno[]>(`/api/professores/${professorId}/alunos`)
}

export function registrarNivel(alunoId: number, professorId: number, nivelId: number) {
  return pedir(`/api/alunos/${alunoId}/niveis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ professorId, nivelId }),
  })
}
