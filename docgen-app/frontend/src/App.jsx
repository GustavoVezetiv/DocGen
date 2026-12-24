/*
 * App.jsx - Componente principal do DocGen
 * Interface split-view com Monaco Editor e preview em tempo real
 */
import { useState, useCallback, useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'

// ----------------------------------------------------------------
// Conteúdo inicial de exemplo para o editor
// ----------------------------------------------------------------
const INITIAL_HTML = `<h1>Relatório Executivo Q1 2025</h1>

<p>Este documento apresenta os resultados consolidados do primeiro trimestre de 2025, com análise de desempenho financeiro, crescimento de equipe e projeções para o próximo período.</p>

<h2>Resumo Financeiro</h2>

<table>
  <thead>
    <tr>
      <th>Métrica</th>
      <th>Q1 2024</th>
      <th>Q1 2025</th>
      <th>∆ %</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Receita Bruta</td>
      <td>R$ 1.200.000</td>
      <td>R$ 1.850.000</td>
      <td>+54,2%</td>
    </tr>
    <tr>
      <td>Lucro Líquido</td>
      <td>R$ 280.000</td>
      <td>R$ 490.000</td>
      <td>+75,0%</td>
    </tr>
    <tr>
      <td>Novos Clientes</td>
      <td>38</td>
      <td>67</td>
      <td>+76,3%</td>
    </tr>
  </tbody>
</table>

<h2>Destaques do Período</h2>

<ul>
  <li>Lançamento da plataforma <strong>DocGen</strong> com alta adoção inicial.</li>
  <li>Expansão da equipe de engenharia em 12 novos colaboradores.</li>
  <li>Contrato enterprise fechado com grupo hospitalar regional.</li>
</ul>

<blockquote>
  "O crescimento acelerado reflete a solidez da nossa estratégia de produto e a execução disciplinada dos times." — CEO
</blockquote>

<h2>Próximos Passos</h2>

<ol>
  <li>Finalizar migração de infraestrutura para multi-region.</li>
  <li>Lançar módulo de assinatura digital integrado.</li>
  <li>Iniciar programa de parceiros ISV.</li>
</ol>`

const INITIAL_CSS = `/* Estilos locais do documento */
body {
  /* Sobrepõe a fonte padrão para este doc */
  font-family: "Helvetica Neue", Arial, sans-serif;
}

h1 {
  color: #1e40af;
  border-color: #1e40af;
}

h2 {
  color: #1e3a5f;
}

table th {
  background-color: #1e40af;
}

blockquote {
  border-left-color: #1e40af;
  background: #eff6ff;
}`

// ----------------------------------------------------------------
// Constante da URL da API
// ----------------------------------------------------------------
const API_URL = import.meta.env.DEV ? 'http://localhost:8000/generate-pdf' : '/generate-pdf'

// ----------------------------------------------------------------
// Tema: acompanha o claro ou escuro do sistema, inclusive no editor
// ----------------------------------------------------------------
const temaEscuro = window.matchMedia('(prefers-color-scheme: dark)')

function useTemaEscuro() {
  const [escuro, setEscuro] = useState(temaEscuro.matches)
  useEffect(() => {
    const mudar = (evento) => setEscuro(evento.matches)
    temaEscuro.addEventListener('change', mudar)
    return () => temaEscuro.removeEventListener('change', mudar)
  }, [])
  return escuro
}

function definirTemas(monaco) {
  monaco.editor.defineTheme('docgen-escuro', {
    base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#171717' },
  })
  monaco.editor.defineTheme('docgen-claro', {
    base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#f3f3f1' },
  })
}

// ----------------------------------------------------------------
// Componente principal
// ----------------------------------------------------------------
export default function App() {
  const escuro = useTemaEscuro()

  // Estado dos editores
  const [html, setHtml]       = useState(INITIAL_HTML)
  const [css, setCss]         = useState(INITIAL_CSS)
  const [activeTab, setActiveTab] = useState('html') // 'html' | 'css'

  // Estado da exportação
  const [exporting, setExporting]     = useState(false)
  const [exportError, setExportError] = useState(null)
  const [exportSuccess, setExportSuccess] = useState(false)

  // Referência do iframe para o live preview
  const iframeRef = useRef(null)

  // Monta o srcDoc do iframe com o HTML + CSS combinados
  const previewDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      font-family: Georgia, serif;
      font-size: 14px;
      line-height: 1.7;
      color: #1a1a1a;
      padding: 40px 48px;
      max-width: 900px;
      margin: 0 auto;
    }
    h1 { font-size: 26px; border-bottom: 2px solid #2563eb; padding-bottom: 8px; margin-top: 0; }
    h2 { font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 1em 0; }
    th { background: #2563eb; color: white; padding: 8px 12px; text-align: left; }
    td { padding: 7px 12px; border-bottom: 1px solid #e5e7eb; }
    tr:nth-child(even) td { background: #f8fafc; }
    blockquote { border-left: 4px solid #2563eb; margin: 1em 0; padding: 0.5em 1em; background: #eff6ff; font-style: italic; }
    ul, ol { padding-left: 1.5em; }
    li { margin: 0.3em 0; }
  </style>
  <style>${css}</style>
</head>
<body>${html}</body>
</html>`

  // Dispara o download do PDF gerado pelo backend
  const handleExport = useCallback(async () => {
    setExporting(true)
    setExportError(null)
    setExportSuccess(false)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, css }),
      })

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}))
        throw new Error(detail?.detail || `Erro HTTP ${response.status}`)
      }

      // Converte a resposta em Blob e aciona o download
      const blob = await response.blob()
      const url  = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href  = url
      link.download = 'documento.pdf'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 3000)
    } catch (err) {
      setExportError(err.message)
    } finally {
      setExporting(false)
    }
  }, [html, css])

  return (
    <div className="flex flex-col h-screen bg-fundo text-tinta select-none">

      {/* ============================================================
          HEADER
      ============================================================ */}
      <header className="flex items-center justify-between px-5 py-3 bg-fundo shrink-0 z-10">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight">DocGen</h1>
          <span className="hidden sm:inline text-sm font-semibold text-suave bg-bloco px-3 py-1 rounded-full ml-1">
            MVP
          </span>
        </div>

        {/* Controles centrais */}
        <div className="hidden md:flex items-center gap-1.5 text-sm font-semibold text-suave">
          <svg className="w-3 h-3 text-bom" fill="currentColor" viewBox="0 0 8 8">
            <circle cx="4" cy="4" r="3" />
          </svg>
          Prévia ao vivo
        </div>

        {/* Botão Exportar */}
        <div className="flex items-center gap-3">
          {exportError && (
            <span className="text-atraso text-sm font-semibold max-w-[240px] truncate" title={exportError}>
              {exportError}
            </span>
          )}
          {exportSuccess && (
            <span className="text-bom text-sm font-semibold">PDF baixado</span>
          )}

          <button
            id="btn-export-pdf"
            onClick={handleExport}
            disabled={exporting}
            className={`
              flex items-center gap-2 min-h-[48px] px-5 rounded-2xl text-base font-bold bg-violeta text-white
              transition-colors duration-150
              ${exporting
                ? 'cursor-not-allowed opacity-70'
                : 'hover:bg-violeta-forte active:scale-95'
              }
            `}
          >
            {exporting ? (
              <>
                <svg className="w-4 h-4 spinner" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Gerando…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Exportar PDF
              </>
            )}
          </button>
        </div>
      </header>

      {/* ============================================================
          SPLIT VIEW PRINCIPAL
      ============================================================ */}
      <div className="flex flex-1 flex-col gap-2.5 overflow-hidden px-3 md:flex-row md:px-5">

        {/* ---- PAINEL ESQUERDO: Editores ---- */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-bloco">

          {/* Abas HTML / CSS */}
          <div className="flex items-center gap-1.5 p-2.5 shrink-0">
            <TabButton
              id="tab-html"
              label="HTML"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              }
              active={activeTab === 'html'}
              onClick={() => setActiveTab('html')}
            />
            <TabButton
              id="tab-css"
              label="CSS"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
              }
              active={activeTab === 'css'}
              onClick={() => setActiveTab('css')}
            />

            {/* contador de linhas */}
            <div className="ml-auto px-3 text-sm text-suave hidden sm:block">
              {activeTab === 'html'
                ? `${html.split('\n').length} linhas`
                : `${css.split('\n').length} linhas`}
            </div>
          </div>

          {/* Monaco Editor – HTML */}
          <div className={`flex-1 overflow-hidden ${activeTab !== 'html' ? 'hidden' : ''}`}>
            <Editor
              height="100%"
              defaultLanguage="html"
              theme={escuro ? 'docgen-escuro' : 'docgen-claro'}
              beforeMount={definirTemas}
              value={html}
              onChange={(val) => setHtml(val ?? '')}
              options={{
                fontSize: 14,
                fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                padding: { top: 12, bottom: 12 },
                lineNumbersMinChars: 3,
                renderLineHighlight: 'line',
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                cursorSmoothCaretAnimation: 'on',
              }}
            />
          </div>

          {/* Monaco Editor – CSS */}
          <div className={`flex-1 overflow-hidden ${activeTab !== 'css' ? 'hidden' : ''}`}>
            <Editor
              height="100%"
              defaultLanguage="css"
              theme={escuro ? 'docgen-escuro' : 'docgen-claro'}
              beforeMount={definirTemas}
              value={css}
              onChange={(val) => setCss(val ?? '')}
              options={{
                fontSize: 14,
                fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                padding: { top: 12, bottom: 12 },
                lineNumbersMinChars: 3,
                renderLineHighlight: 'line',
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                cursorSmoothCaretAnimation: 'on',
              }}
            />
          </div>
        </div>

        {/* ---- PAINEL DIREITO: Live Preview ---- */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-bloco">
          {/* Barra do preview */}
          <div className="flex items-center justify-between min-h-[64px] px-5 shrink-0">
            <div className="flex items-center gap-2 text-base font-bold">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Prévia
            </div>
            <div className="flex items-center gap-1.5 text-sm text-suave">
              <span className="hidden sm:inline">documento.pdf</span>
            </div>
          </div>

          {/* iframe do preview A4 */}
          <div className="flex-1 overflow-auto bg-mesa flex p-5">
            <div
              style={{
                width: '794px',           /* ~A4 em 96 dpi */
                minHeight: '1123px',      /* A4 altura */
                flexShrink: 0,
                margin: '0 auto',
                borderRadius: '6px',
                overflow: 'hidden',
              }}
            >
              <iframe
                ref={iframeRef}
                id="preview-iframe"
                title="Prévia do documento"
                srcDoc={previewDoc}
                className="preview-frame"
                style={{ width: '100%', height: '100%', minHeight: '1123px', border: 'none' }}
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          STATUSBAR
      ============================================================ */}
      <div className="flex items-center justify-between px-5 py-2.5 shrink-0">
        <div className="flex items-center gap-4 text-sm text-suave">
          <span>DocGen v1.0</span>
          <span className="hidden sm:inline">PDF feito com WeasyPrint</span>
        </div>
        <div className="text-sm text-suave">
          Folha A4
        </div>
      </div>

    </div>
  )
}

// ----------------------------------------------------------------
// Componente auxiliar: botão de aba
// ----------------------------------------------------------------
function TabButton({ id, label, icon, active, onClick }) {
  return (
    <button
      id={id}
      onClick={onClick}
      aria-pressed={active}
      className={`
        flex items-center gap-1.5 min-h-[44px] px-4 rounded-2xl text-base font-bold
        transition-colors duration-150
        ${active ? 'bg-tinta text-fundo' : 'text-suave hover:text-tinta'}
      `}
    >
      {icon}
      {label}
    </button>
  )
}
