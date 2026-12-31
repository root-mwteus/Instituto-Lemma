/**
 * Renderização de LaTeX (KaTeX) para o banco de questões do Instituto LEMMA.
 *
 * Delimitadores aceitos no enunciado, alternativas, afirmativas, gabarito e resolução:
 *   $...$            LaTeX inline
 *   $$...$$          LaTeX em bloco (centralizado)
 *   \(...\)          LaTeX inline
 *   \[...\]          LaTeX em bloco
 *   \begin{env}...\end{env}   ambientes (align, cases, gathered, ...)
 *
 * Se o KaTeX não carregar (CDN bloqueado/offline), a página continua funcionando:
 * o LaTeX aparece como texto puro em vez de quebrar o render da questão.
 */

export const DELIMITADORES = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
  { left: '\\begin{align}', right: '\\end{align}', display: true },
  { left: '\\begin{align*}', right: '\\end{align*}', display: true },
  { left: '\\begin{aligned}', right: '\\end{aligned}', display: true },
  { left: '\\begin{gather}', right: '\\end{gather}', display: true },
  { left: '\\begin{gather*}', right: '\\end{gather*}', display: true },
  { left: '\\begin{cases}', right: '\\end{cases}', display: true },
];

const ESPERA_MAXIMA_MS = 8000;
const INTERVALO_MS = 100;

let promessaKatex = null;
const jaRenderizado = new WeakSet();

/** Resolve quando o KaTeX (com auto-render) estiver disponível; false se não carregar. */
export function carregarKatex() {
  if (promessaKatex) return promessaKatex;

  promessaKatex = new Promise(resolve => {
    if (window.renderMathInElement) return resolve(true);

    const limite = Date.now() + ESPERA_MAXIMA_MS;
    const timer = setInterval(() => {
      if (window.renderMathInElement) {
        clearInterval(timer);
        resolve(true);
      } else if (Date.now() > limite) {
        clearInterval(timer);
        console.warn('KaTeX não carregou: o LaTeX será exibido como texto puro.');
        resolve(false);
      }
    }, INTERVALO_MS);
  });

  return promessaKatex;
}

/**
 * Renderiza o LaTeX contido em `escopo` (um elemento do DOM).
 * Seguro para chamar várias vezes no mesmo elemento: só renderiza uma vez.
 * Também seguro para elementos escondidos no momento da chamada — por isso
 * os blocos ocultos (gabarito, resolução) só são renderizados ao serem revelados.
 */
export async function renderMath(escopo) {
  if (!escopo || jaRenderizado.has(escopo)) return;

  jaRenderizado.add(escopo);

  const disponivel = await carregarKatex();
  if (!disponivel) {
    jaRenderizado.delete(escopo); // permite tentar de novo caso o CDN volte
    return;
  }

  try {
    window.renderMathInElement(escopo, {
      delimiters: DELIMITADORES,
      throwOnError: false,
      strict: false,
      errorColor: '#f87171',
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'select'],
    });
  } catch (err) {
    console.warn('Falha ao renderizar LaTeX:', err);
  }
}
