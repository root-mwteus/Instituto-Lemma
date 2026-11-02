// Suas credenciais do Supabase
const SUPABASE_URL = 'https://xtmnwjiqmesvmdgfvpkk.supabase.co';
const SUPABASE_KEY = 'sb_publishable__zF0cmbP4XPdQAnLjIz4rw_HKa95Gi5';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

const ADMIN_ID = 'c27f8659-e644-4fa7-8525-c84ec58d2ac3';

// CADASTRO
async function fazerCadastro() {
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;
  const msg = document.getElementById('mensagem');

  const { data, error } = await db.auth.signUp({ email, password: senha });

  if (error) {
    msg.textContent = 'Erro: ' + error.message;
    msg.style.color = '#ff8080';
  } else {
    msg.textContent = 'Conta criada! Verifique seu e-mail para confirmar.';
    msg.style.color = '#4ade80';
  }
}

// LOGIN
async function fazerLogin() {
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;
  const msg = document.getElementById('mensagem');
  const btn = document.getElementById('btnEntrar');

  if (btn) { btn.disabled = true; btn.textContent = 'Entrando...'; }
  msg.textContent = '';

  const { error } = await db.auth.signInWithPassword({ email, password: senha });

  if (error) {
    msg.textContent = 'E-mail ou senha incorretos.';
    msg.style.color = '#ff8080';
    if (btn) { btn.disabled = false; btn.textContent = 'Entrar'; }
  } else {
    window.location.href = window.location.pathname.includes('/pages/') ? 'painel.html' : 'pages/painel.html';
  }
}

// SAIR
async function sair() {
  await db.auth.signOut();
  window.location.href = window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html';
}

// PROTEÇÃO DO PAINEL
async function verificarLogin() {
  const { data } = await db.auth.getUser();
  if (data.user) {
    const el = document.getElementById('usuario');
    if (el) el.textContent = 'Logado como: ' + data.user.email;
  } else {
    if (window.location.pathname.includes('painel')) {
      window.location.href = window.location.pathname.includes('/pages/') ? 'login.html' : 'pages/login.html';
    }
  }
}
verificarLogin();

// ===== PERFIL =====
async function carregarPerfil() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) { window.location.href = window.location.pathname.includes('/pages/') ? 'login.html' : 'pages/login.html'; return; }

  const { data } = await db.from('perfis').select('*').eq('id', user.id).single();
  if (data) {
    if (document.getElementById('nomeUsuario')) document.getElementById('nomeUsuario').value = data.nome_usuario || '';
    if (document.getElementById('bio')) document.getElementById('bio').value = data.bio || '';
    if (data.avatar_url && document.getElementById('preview')) document.getElementById('preview').src = data.avatar_url;
  }
}

async function salvarPerfil() {
  const { data: { user } } = await db.auth.getUser();
  const msg = document.getElementById('mensagem');
  const nome = document.getElementById('nomeUsuario').value.trim();
  const bio = document.getElementById('bio').value.trim();
  const arquivo = document.getElementById('avatar').files[0];

  let avatar_url = document.getElementById('preview').src;

  if (arquivo) {
    const caminho = `${user.id}/${Date.now()}_${arquivo.name}`;
    const { error: upErro } = await db.storage.from('avatars').upload(caminho, arquivo, { upsert: true });
    if (upErro) { msg.textContent = 'Erro ao enviar foto: ' + upErro.message; msg.style.color = '#ff8080'; return; }
    avatar_url = db.storage.from('avatars').getPublicUrl(caminho).data.publicUrl;
  }

  const { error } = await db.from('perfis').upsert({
    id: user.id, nome_usuario: nome, bio, avatar_url, atualizado_em: new Date()
  });

  if (error) { msg.textContent = 'Erro: ' + error.message; msg.style.color = '#ff8080'; }
  else { msg.textContent = 'Perfil salvo com sucesso.'; msg.style.color = '#4ade80'; }
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('avatar');
  if (input) input.addEventListener('change', e => {
    const f = e.target.files[0];
    if (f) document.getElementById('preview').src = URL.createObjectURL(f);
  });
  if (window.location.pathname.includes('perfil')) carregarPerfil();
});

// ===== FOTO NA HOME =====
async function atualizarBotaoEntrar() {
  const alvoDesktop = document.getElementById('areaEntrar');
  const alvoMobile = document.getElementById('areaEntrarMobile');
  if (!alvoDesktop && !alvoMobile) return;

  const { data: { user } } = await db.auth.getUser();
  if (!user) return;

  const { data } = await db.from('perfis').select('avatar_url').eq('id', user.id).single();
  const foto = (data && data.avatar_url) ? data.avatar_url : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%2316131f'/%3E%3Ccircle cx='20' cy='15' r='6' fill='%23c4b5fd'/%3E%3Cpath d='M9 34c0-6 5-10 11-10s11 4 11 10' fill='%23c4b5fd'/%3E%3C/svg%3E";

  const fotoHTML = `
    <a href="${window.location.pathname.includes('/pages/') ? 'perfil.html' : 'pages/perfil.html'}" title="Meu Perfil">
      <img src="${foto}" alt="Perfil"
           style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #fff;cursor:pointer;vertical-align:middle;">
    </a>`;

  if (alvoDesktop) alvoDesktop.innerHTML = fotoHTML;
  if (alvoMobile) alvoMobile.innerHTML = fotoHTML;
}
document.addEventListener('DOMContentLoaded', atualizarBotaoEntrar);

// ===== ADMIN (Caminho A: gera o array para colar nos arquivos) =====
const MAPA = {
  'Matemática': {
    'Aritmética': 'pages/materias/mat-aritmetica.html',
    'Álgebra': 'pages/materias/mat-algebra.html',
    'Geometria': 'pages/materias/mat-geometria.html',
    'Matemática Discreta': 'pages/materias/mat-discreta.html',
    'Cálculo': 'pages/materias/mat-calculo.html',
    'Estatística': 'pages/materias/mat-estatistica.html',
  },
  'Física': {
    'Mecânica Clássica': 'pages/materias/fis-mecanica.html',
    'Termodinâmica e Ondas': 'pages/materias/fis-termo-ondas.html',
    'Eletromagnetismo': 'pages/materias/fis-eletromagnetismo.html',
    'Física Moderna': 'pages/materias/fis-moderna.html',
  },
  'Química': {
    'Físico-Química': 'pages/materias/qui-fisico-quimica.html',
    'Química Geral e Inorgânica': 'pages/materias/qui-geral-inorganica.html',
    'Química Orgânica': 'pages/materias/qui-organica.html',
  },
};

let apostilasAtuais = []; // array em memória

async function protegerAdmin() {
  if (!window.location.pathname.includes('admin')) return;
  const { data: { user } } = await db.auth.getUser();
  if (!user || user.id !== ADMIN_ID) {
    alert('Acesso restrito!');
    window.location.href = window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html';
    return;
  }
  montarSelectAssuntos();
}

function montarSelectAssuntos() {
  const sel = document.getElementById('assuntoSel');
  if (!sel) return;
  for (const materia in MAPA) {
    for (const assunto in MAPA[materia]) {
      const opt = document.createElement('option');
      opt.value = `${materia}||${assunto}`;
      opt.textContent = `${materia} → ${assunto}`;
      opt.dataset.arquivo = MAPA[materia][assunto];
      sel.appendChild(opt);
    }
  }
  sel.addEventListener('change', () => {
    const info = document.getElementById('arquivoInfo');
    const opt = sel.selectedOptions[0];
    info.textContent = opt.dataset.arquivo ? `Arquivo alvo: ${opt.dataset.arquivo}` : '';
  });
}

// Extrai o ID do Drive de um link, ou aceita o ID puro
function extrairId(texto) {
  texto = texto.trim();
  const m = texto.match(/\/d\/([a-zA-Z0-9_-]+)/) || texto.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : texto;
}

// Lê o array colado pelo usuário e monta o seletor de posição
function carregarAtual() {
  const msg = document.getElementById('mensagem');
  const txt = document.getElementById('arrayAtual').value.trim();

  if (!txt) {
    apostilasAtuais = [];
  } else {
    try {
      const bruto = txt.startsWith('[') ? txt : `[${txt}]`;
      const jsonLike = bruto
        .replace(/(\w+)\s*:/g, '"$1":')  // titulo: -> "titulo":
        .replace(/'/g, '"')              // aspas simples -> duplas
        .replace(/,\s*]/g, ']');         // vírgula sobrando antes do ]
      apostilasAtuais = JSON.parse(jsonLike);
    } catch (e) {
      msg.textContent = 'Não foi possível ler o array. Verifique a formatação.';
      msg.style.color = '#ff8080';
      return;
    }
  }

  atualizarSelectPosicao();
  msg.textContent = `${apostilasAtuais.length} apostila(s) carregada(s).`;
  msg.style.color = '#4ade80';
}

function atualizarSelectPosicao() {
  const posSel = document.getElementById('posicao');
  if (!posSel) return;
  posSel.innerHTML = '<option value="fim">Ao final</option>';
  apostilasAtuais.forEach((a, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `Antes de "${a.titulo}"`;
    posSel.appendChild(opt);
  });
}

function gerar() {
  const msg = document.getElementById('mensagem');
  const sel = document.getElementById('assuntoSel');
  const nome = document.getElementById('nome').value.trim();
  const linkRaw = document.getElementById('link').value.trim();
  const pos = document.getElementById('posicao').value;

  if (!sel.value) { msg.textContent = 'Escolha matéria → assunto.'; msg.style.color = '#ff8080'; return; }
  if (!nome || !linkRaw) { msg.textContent = 'Preencha nome e link.'; msg.style.color = '#ff8080'; return; }

  const nova = { titulo: nome, id: extrairId(linkRaw) };

  if (pos === 'fim') {
    apostilasAtuais.push(nova);
  } else {
    apostilasAtuais.splice(parseInt(pos, 10), 0, nova);
  }

  mostrarResultado(sel);
  atualizarSelectPosicao();
  msg.textContent = 'Código gerado abaixo.';
  msg.style.color = '#4ade80';
}

function removerApostila() {
  const msg = document.getElementById('mensagem');
  const sel = document.getElementById('assuntoSel');
  const pos = document.getElementById('posicao').value;

  if (pos === 'fim') { msg.textContent = 'Selecione qual apostila remover no campo Posição.'; msg.style.color = '#ff8080'; return; }
  const i = parseInt(pos, 10);
  const alvo = apostilasAtuais[i];
  if (!confirm(`Remover "${alvo.titulo}"?`)) return;

  apostilasAtuais.splice(i, 1);
  mostrarResultado(sel);
  atualizarSelectPosicao();
  msg.textContent = 'Apostila removida do array. Copie o código atualizado.';
  msg.style.color = '#4ade80';
}

function mostrarResultado(sel) {
  const linhas = apostilasAtuais
    .map(a => `      { titulo: '${a.titulo.replace(/'/g, "\\'")}', id: '${a.id}' },`)
    .join('\n');
  const codigo = `const apostilas = [\n${linhas}\n    ];`;

  document.getElementById('resultado').value = codigo;
  document.getElementById('ondeColar').textContent =
    `Cole substituindo o "const apostilas = [...]" em: ${sel.selectedOptions[0].dataset.arquivo}`;
  document.getElementById('resultadoCard').style.display = 'block';
}

function copiar() {
  const ta = document.getElementById('resultado');
  ta.select();
  navigator.clipboard.writeText(ta.value);
  const msg = document.getElementById('mensagem');
  msg.textContent = 'Copiado.';
  msg.style.color = '#4ade80';
}

protegerAdmin();
