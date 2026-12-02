import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  buscarAlunosDoProfessor,
  buscarNiveis,
  buscarProfessores,
  registrarNivel,
  type Aluno,
  type Nivel,
  type Professor,
} from './api/alfabetizacaoApi'
import logo from './assets/logo.png'
import './NivelAluno.css'

interface Aviso {
  tipo: 'sucesso' | 'erro'
  texto: string
}

function textoDoErro(erro: unknown) {
  return erro instanceof Error ? erro.message : 'Algo deu errado. Tente novamente.'
}

function NivelAluno() {
  const [niveis, setNiveis] = useState<Nivel[]>([])
  const [professores, setProfessores] = useState<Professor[]>([])
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [professorId, setProfessorId] = useState('')
  const [alunoId, setAlunoId] = useState('')
  const [nivelEscolhido, setNivelEscolhido] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  useEffect(() => {
    Promise.all([buscarNiveis(), buscarProfessores()])
      .then(([listaDeNiveis, listaDeProfessores]) => {
        setNiveis(listaDeNiveis)
        setProfessores(listaDeProfessores)
      })
      .catch((erro) => setAviso({ tipo: 'erro', texto: textoDoErro(erro) }))
      .finally(() => setCarregando(false))
  }, [])

  const alunoSelecionado = alunos.find((aluno) => String(aluno.id) === alunoId)

  async function carregarAlunos(novoProfessorId: string) {
    setProfessorId(novoProfessorId)
    setAlunoId('')
    setNivelEscolhido('')
    setAlunos([])
    setAviso(null)
    if (!novoProfessorId) return

    try {
      setAlunos(await buscarAlunosDoProfessor(Number(novoProfessorId)))
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: textoDoErro(erro) })
    }
  }

  async function salvarNivel(evento: FormEvent) {
    evento.preventDefault()
    if (!alunoSelecionado) {
      setAviso({ tipo: 'erro', texto: 'Escolha um aluno para continuar.' })
      return
    }
    if (!nivelEscolhido) {
      setAviso({ tipo: 'erro', texto: 'Escolha um nível de alfabetização para continuar.' })
      return
    }

    setSalvando(true)
    setAviso(null)
    try {
      await registrarNivel(alunoSelecionado.id, Number(professorId), Number(nivelEscolhido))
      const nomeDoNivel = niveis.find((nivel) => String(nivel.id) === nivelEscolhido)?.nome
      setAlunos(await buscarAlunosDoProfessor(Number(professorId)))
      setNivelEscolhido('')
      setAviso({
        tipo: 'sucesso',
        texto: `Nível de ${alunoSelecionado.nome} atualizado para ${nomeDoNivel}.`,
      })
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: textoDoErro(erro) })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <main className="nivel-aluno">
      <header className="nivel-aluno__topo">
        <Link to="/professor" className="relatorio__voltar" aria-label="Voltar">←</Link>
        <img src={logo} className="nivel-aluno__logo" alt="Kids Sabiá" />
      </header>

      <div className="nivel-aluno__painel">
      <h1>Nível de alfabetização</h1>
      <p className="nivel-aluno__intro">Escolha o aluno e registre o nível de alfabetização dele.</p>

      {carregando && <p role="status">Carregando… o primeiro acesso pode demorar um pouco.</p>}

      <form onSubmit={salvarNivel} noValidate>
        <div className="nivel-aluno__campo">
          <label htmlFor="professor">Professor(a)</label>
          <select id="professor" value={professorId} onChange={(e) => carregarAlunos(e.target.value)}>
            <option value="">Selecione</option>
            {professores.map((professor) => (
              <option key={professor.id} value={professor.id}>{professor.nome}</option>
            ))}
          </select>
        </div>

        <div className="nivel-aluno__campo">
          <label htmlFor="aluno">Aluno(a)</label>
          <select
            id="aluno"
            value={alunoId}
            disabled={!professorId}
            onChange={(e) => { setAlunoId(e.target.value); setNivelEscolhido(''); setAviso(null) }}
          >
            <option value="">Selecione</option>
            {alunos.map((aluno) => (
              <option key={aluno.id} value={aluno.id}>{aluno.nome}</option>
            ))}
          </select>
        </div>

        {alunoSelecionado && (
          <p className="nivel-aluno__atual">
            Nível atual de {alunoSelecionado.nome}: <strong>{alunoSelecionado.nivelAtual.nome}</strong>
          </p>
        )}

        <fieldset disabled={!alunoSelecionado}>
          <legend>Novo nível</legend>
          {niveis.map((nivel) => (
            <label key={nivel.id} className="nivel-aluno__opcao">
              <input
                type="radio"
                name="nivel"
                value={nivel.id}
                checked={nivelEscolhido === String(nivel.id)}
                onChange={(e) => setNivelEscolhido(e.target.value)}
              />
              <span>{nivel.nome}</span>
            </label>
          ))}
        </fieldset>

        <button type="submit" className="nivel-aluno__salvar" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar nível'}
        </button>
      </form>
      </div>

      {aviso && (
        <p className={`nivel-aluno__aviso nivel-aluno__aviso--${aviso.tipo}`} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>
          {aviso.texto}
        </p>
      )}
    </main>
  )
}

export default NivelAluno
