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
 * Além da matemática, comandos de texto escritos no hábito do LaTeX
 * (\textbf, \textit, \emph, \underline, \texttt) viram marcação HTML de verdade,
 * inclusive quando envolvem fórmulas: "\textbf{Coloque $sen x$ em evidência}".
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

/** Comandos de texto aceitos fora da matemática. */
const COMANDOS_TEXTO = {
  textbf: 'strong',
  textit: 'em',
  emph: 'em',
  underline: 'u',
  texttt: 'code',
};

/** Ambientes que abrem uma região de matemática por conta própria. */
const AMBIENTES = ['align', 'align*', 'aligned', 'gather', 'gather*', 'cases'];

/** Delimitadores simples, do mais longo para o mais curto. */
const DELIMITADORES_SIMPLES = ['$$', '\\[', '\\(', '$'];

let promessaKatex = null;
const jaRenderizado = new WeakSet();

function escapar(txt = '') {
  const div = document.createElement('div');
  div.textContent = txt;
  return div.innerHTML;
}

/**
 * Se em `i` começa uma região de matemática, devolve o índice logo depois do fim
 * dela; caso contrário, -1. É o que impede que comandos dentro de $...$ sejam
 * convertidos por engano.
 */
function fimDaMatematica(texto, i) {
  const ambiente = texto.slice(i).match(/^\\begin\{([a-zA-Z*]+)\}/);
  if (ambiente && AMBIENTES.includes(ambiente[1])) {
    const fecha = `\\end{${ambiente[1]}}`;
    const j = texto.indexOf(fecha, i + ambiente[0].length);
    return j === -1 ? -1 : j + fecha.length;
  }

  for (const delim of DELIMITADORES_SIMPLES) {
    if (!texto.startsWith(delim, i)) continue;
    const j = texto.indexOf(delim, i + delim.length);
    if (j === -1) return -1; // delimitador sem par: fica como texto comum
    return j + delim.length;
  }

  return -1;
}

/**
 * `i` aponta para a chave de abertura; devolve o índice depois da chave que fecha
 * o grupo. Chaves dentro de fórmulas não contam.
 */
function fimDoGrupo(texto, i) {
  let nivel = 1;
  let j = i + 1;

  while (j < texto.length) {
    const fim = fimDaMatematica(texto, j);
    if (fim !== -1) {
      j = fim;
      continue;
    }

    if (texto[j] === '{') nivel++;
    else if (texto[j] === '}') {
      nivel--;
      if (nivel === 0) return j + 1;
    }
    j++;
  }

  return -1;
}

/**
 * Escapa o HTML e converte os comandos de texto em marcação, deixando intactas
 * as regiões de matemática (o KaTeX cuida delas depois).
 * Use no lugar de escapar() nos campos que aceitam LaTeX.
 */
export function formatarTexto(texto = '') {
  const comando = /\\(textbf|textit|emph|underline|texttt)\{/y;
  const partes = [];
  let i = 0;
  let comum = '';

  while (i < texto.length) {
    const fimMath = fimDaMatematica(texto, i);
    if (fimMath !== -1) {
      comum += texto.slice(i, fimMath);
      i = fimMath;
      continue;
    }

    comando.lastIndex = i;
    const m = comando.exec(texto);

    if (m) {
      const inicioCorpo = m.index + m[0].length;
      const fimCorpo = fimDoGrupo(texto, inicioCorpo - 1);

      if (fimCorpo !== -1) {
        partes.push(escapar(comum));
        comum = '';
        const tag = COMANDOS_TEXTO[m[1]];
        partes.push(`<${tag}>${formatarTexto(texto.slice(inicioCorpo, fimCorpo - 1))}</${tag}>`);
        i = fimCorpo;
        continue;
      }
    }

    comum += texto[i];
    i++;
  }

  partes.push(escapar(comum));
  return partes.join('');
}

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
