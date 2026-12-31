import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import { renderMath, formatarTexto } from './math-latex.js';

const SUPABASE_URL = 'https://xtmnwjiqmesvmdgfvpkk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__zF0cmbP4XPdQAnLjIz4rw_HKa95Gi5';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const lista = document.getElementById('lista');
const contador = document.getElementById('contador');
const busca = document.getElementById('busca');
const btnMais = document.getElementById('carregar-mais');
const fInst = document.getElementById('f-instituicao');
const fAno = document.getElementById('f-ano');
const fMat = document.getElementById('f-materia');
const fDif = document.getElementById('f-dificuldade');

let todas = [];
let filtradas = [];
let exibidas = 0;
const POR_PAGINA = 10;
const MIN_RESPOSTAS = 5;

const CHAVE_LS = 'lemma_respondidas';

function carregarRespondidas() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_LS)) || {};
  } catch {
    return {};
  }
}

function salvarResposta(id, letra) {
  const map = carregarRespondidas();
  map[id] = letra;
  localStorage.setItem(CHAVE_LS, JSON.stringify(map));
}

const respondidas = carregarRespondidas();

function calcularDificuldade(q) {
  const total = q.total_respostas || 0;
  if (total < MIN_RESPOSTAS) return { chave: 'nova', label: 'Nova' };

  const taxa = (q.total_acertos || 0) / total * 100;
  if (taxa >= 70) return { chave: 'facil', label: 'Fácil' };
  if (taxa >= 40) return { chave: 'media', label: 'Média' };
  return { chave: 'dificil', label: 'Difícil' };
}

async function carregar() {
  const { data, error } = await supabase
    .from('questoes')
    .select('*')
    .order('id', { ascending: false });

  if (error) {
    lista.innerHTML = `<p class="vazio">Erro ao carregar: ${error.message}</p>`;
    return;
  }

  todas = data || [];
  preencherFiltros();
  aplicar();
}

function preencherFiltros() {
  const instituicoes = [...new Set(todas.map(q => q.instituicao).filter(Boolean))].sort();
  const anos = [...new Set(todas.map(q => q.ano).filter(Boolean))].sort((a, b) => b - a);
  const materias = [...new Set(todas.map(q => q.materia).filter(Boolean))].sort();

  instituicoes.forEach(v => fInst.add(new Option(v, v)));
  anos.forEach(v => fAno.add(new Option(v, v)));
  materias.forEach(v => fMat.add(new Option(v, v)));
}

function aplicar() {
  const termo = busca.value.trim().toLowerCase();

  filtradas = todas.filter(q =>
    (!fInst.value || q.instituicao === fInst.value) &&
    (!fAno.value || String(q.ano) === fAno.value) &&
    (!fMat.value || q.materia === fMat.value) &&
    (!fDif.value || calcularDificuldade(q).chave === fDif.value) &&
    (!termo || (q.enunciado || '').toLowerCase().includes(termo))
  );

  exibidas = 0;
  lista.innerHTML = '';
  contador.textContent = `${filtradas.length} questão(ões) encontrada(s)`;

  if (!filtradas.length) {
    lista.innerHTML = `<p class="vazio">Nenhuma questão encontrada.</p>`;
    btnMais.style.display = 'none';
    return;
  }

  renderMais();
}

function renderMais() {
  const lote = filtradas.slice(exibidas, exibidas + POR_PAGINA);
  const inicio = lista.children.length;

  lista.insertAdjacentHTML('beforeend', lote.map(q => {
    const dif = calcularDificuldade(q);
    const total = q.total_respostas || 0;
    const taxa = total ? Math.round((q.total_acertos || 0) / total * 100) : 0;
    const tipo = q.tipo || '5alt';

    let corpoResposta = '';

    if (tipo === 'vf') {
      corpoResposta = `
        <div class="alternativas">
          <div class="alt" data-letra="V"><span class="letra">V)</span><span>Verdadeiro</span></div>
          <div class="alt" data-letra="F"><span class="letra">F)</span><span>Falso</span></div>
        </div>`;

    } else if (tipo === 'discursiva') {
      corpoResposta = `
        <div class="discursiva-box">
          <button class="btn-gabarito" type="button">Ver gabarito</button>
          <div class="gabarito" style="display:none;">${formatarTexto(q.correta || '')}</div>
        </div>`;

    } else if (tipo === 'somatorio') {
      const itens = Object.keys(q.alternativas || {})
        .sort((a, b) => a - b)
        .map(val => `
          <div class="alt-soma">
            <span class="letra">${String(val).padStart(2,'0')})</span>
            <span>${formatarTexto(q.alternativas[val])}</span>
          </div>`).join('');
      corpoResposta = `
        <div class="alternativas">${itens}</div>
        <div class="somatorio-box">
          <label>Sua resposta (soma):
            <input type="number" class="input-soma" placeholder="Ex: 23">
          </label>
          <button class="btn-conferir-soma" type="button">Conferir</button>
          <div class="resultado-soma"></div>
        </div>`;

    } else {
      const alts = ['A','B','C','D','E']
        .filter(letra => q.alternativas?.[letra])
        .map(letra => `
          <div class="alt" data-letra="${letra}">
            <span class="letra">${letra})</span>
            <span>${formatarTexto(q.alternativas[letra])}</span>
          </div>`).join('');
      corpoResposta = `<div class="alternativas">${alts}</div>`;
    }

    return `
      <div class="questao" data-id="${q.id}" data-correta="${q.correta}" data-tipo="${tipo}" data-respondida="false">
        <div class="tags">
          ${q.instituicao ? `<span class="tag">${escapar(q.instituicao)}</span>` : ''}
          ${q.ano ? `<span class="tag">${q.ano}</span>` : ''}
          <span class="tag">${escapar(q.materia)}</span>
          <span class="tag">${escapar(q.assunto)}</span>
          <span class="tag dif-${dif.chave}">${dif.label}</span>
        </div>
        <div class="enunciado">${formatarTexto(q.enunciado)}</div>
        ${q.imagem_url ? `<img src="${q.imagem_url}" alt="imagem da questão" loading="lazy">` : ''}
        ${corpoResposta}
        ${q.explicacao ? `<div class="explicacao"><strong>Resolução:</strong> ${formatarTexto(q.explicacao)}</div>` : ''}
        <div class="stats">${total ? `${taxa}% de acerto · ${total} resposta(s)` : 'Ainda sem respostas'}</div>
      </div>
    `;
  }).join(''));

  exibidas += lote.length;
  btnMais.style.display = exibidas < filtradas.length ? 'block' : 'none';

  restaurarRespondidas();
  renderMathDosCartoes(inicio);
}

/**
 * Renderiza o LaTeX das partes sempre visíveis dos cartões recém-inseridos.
 * Resolução e gabarito ficam escondidos (display:none) — nesses o KaTeX mede
 * errado, então são renderizados só quando revelados.
 */
function renderMathDosCartoes(aPartirDe = 0) {
  [...lista.children].slice(aPartirDe).forEach(cartao => {
    cartao.querySelectorAll('.enunciado, .alternativas').forEach(renderMath);
  });
}

function restaurarRespondidas() {
  lista.querySelectorAll('.questao').forEach(questao => {
    const id = questao.dataset.id;
    const tipo = questao.dataset.tipo;
    if (questao.dataset.respondida === 'true') return;
    if (!(id in respondidas)) return;
    if (tipo === 'discursiva' || tipo === 'somatorio') return; // esses não usam .alt

    const escolhida = respondidas[id];
    const correta = questao.dataset.correta;
    questao.dataset.respondida = 'true';

    questao.querySelectorAll('.alt').forEach(a => {
      a.classList.add('desativada');
      if (a.dataset.letra === correta) a.classList.add('correta');
      if (a.dataset.letra === escolhida && escolhida !== correta) a.classList.add('errada');
    });

    const exp = questao.querySelector('.explicacao');
    if (exp) {
      exp.classList.add('visivel');
      renderMath(exp);
    }
  });
}

// Correção ao clicar em alternativa (múltipla escolha e V/F)
lista.addEventListener('click', async (e) => {
  const alt = e.target.closest('.alt');
  if (!alt) return;

  const questao = alt.closest('.questao');
  const id = questao.dataset.id;

  if (questao.dataset.respondida === 'true' || id in respondidas) return;
  questao.dataset.respondida = 'true';

  const correta = questao.dataset.correta;
  const escolhida = alt.dataset.letra;
  const acertou = escolhida === correta;

  questao.querySelectorAll('.alt').forEach(a => {
    a.classList.add('desativada');
    if (a.dataset.letra === correta) a.classList.add('correta');
  });

  if (!acertou) alt.classList.add('errada');

  const exp = questao.querySelector('.explicacao');
  if (exp) {
    exp.classList.add('visivel');
    renderMath(exp);
  }

  respondidas[id] = escolhida;
  salvarResposta(id, escolhida);

  const { error } = await supabase.rpc('registrar_resposta', {
    q_id: id,
    acertou
  });
  if (error) console.warn('Erro ao registrar resposta:', error.message);

  atualizarStats(questao, acertou);
});

// Gabarito de discursiva
lista.addEventListener('click', e => {
  if (!e.target.classList.contains('btn-gabarito')) return;
  const g = e.target.nextElementSibling;
  const visivel = g.style.display !== 'none';
  g.style.display = visivel ? 'none' : 'block';
  e.target.textContent = visivel ? 'Ver gabarito' : 'Ocultar gabarito';
  if (!visivel) renderMath(g);
});

// Conferir somatório
lista.addEventListener('click', e => {
  if (!e.target.classList.contains('btn-conferir-soma')) return;
  const box = e.target.closest('.somatorio-box');
  const questao = e.target.closest('.questao');
  const valor = box.querySelector('.input-soma').value.trim();
  const correta = questao.dataset.correta;
  const res = box.querySelector('.resultado-soma');
  if (valor === correta) {
    res.textContent = 'Correto.';
    res.style.color = '#4ade80';
  } else {
    res.textContent = `Incorreto. Resposta correta: ${correta}`;
    res.style.color = '#f87171';
  }
});

function atualizarStats(questao, acertou) {
  const q = todas.find(x => x.id === questao.dataset.id);
  if (!q) return;

  q.total_respostas = (q.total_respostas || 0) + 1;
  q.total_acertos = (q.total_acertos || 0) + (acertou ? 1 : 0);

  const taxa = Math.round(q.total_acertos / q.total_respostas * 100);
  const stats = questao.querySelector('.stats');
  if (stats) stats.textContent = `${taxa}% de acerto · ${q.total_respostas} resposta(s)`;

  const dif = calcularDificuldade(q);
  const tag = questao.querySelector('[class*="dif-"]');
  if (tag) {
    tag.className = `tag dif-${dif.chave}`;
    tag.textContent = dif.label;
  }
}

function escapar(txt = '') {
  const div = document.createElement('div');
  div.textContent = txt;
  return div.innerHTML;
}

let timer;
busca.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(aplicar, 300);
});

[fInst, fAno, fMat, fDif].forEach(f => f.addEventListener('change', aplicar));
btnMais.addEventListener('click', renderMais);

carregar();
