// Suas credenciais do Supabase
const SUPABASE_URL = 'https://xtmnwjiqmesvmdgfvpkk.supabase.co';
const SUPABASE_KEY = 'sb_publishable__zF0cmbP4XPdQAnLjIz4rw_HKa95Gi5';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

const ADMIN_ID = 'c27f8659-e644-4fa7-8525-c84ec58d2ac3';

// Utilitário para evitar XSS
function escaparHTML(txt = '') {
  const div = document.createElement('div');
  div.textContent = txt;
  return div.innerHTML;
}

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

// ===== CARREGAMENTO DE APOSTILAS NO FRONT-END VIA SUPABASE =====
async function carregarApostilas(assunto) {
  const sumario = document.getElementById('sumarioList');
  const lista = document.getElementById('apostilasList');
  if (!sumario || !lista) return;

  sumario.innerHTML = '<li style="opacity:.6;">Carregando acervo...</li>';
  lista.innerHTML = '<p class="vazio">Carregando apostilas...</p>';

  const { data, error } = await db
    .from('apostilas')
    .select('*')
    .eq('assunto', assunto)
    .order('ordem', { ascending: true })
    .order('criado_em', { ascending: true });

  if (error || !data || data.length === 0) {
    sumario.innerHTML = '<li style="opacity:.7;">Em breve…</li>';
    lista.innerHTML = '<p class="vazio">Nenhuma apostila publicada ainda. Em breve.</p>';
    return;
  }

  sumario.innerHTML = data
    .map((a, i) => `<li><a href="#apostila-${i}">${escaparHTML(a.titulo)}</a></li>`)
    .join('');

  lista.innerHTML = data
    .map((a, i) => {
      const isDirectPdf = Boolean(a.pdf_url) || (a.drive_id && a.drive_id.startsWith('http'));
      const linkVer = a.pdf_url || (isDirectPdf ? a.drive_id : `https://drive.google.com/file/d/${a.drive_id}/view`);
      const linkPreview = a.pdf_url || (isDirectPdf ? a.drive_id : `https://drive.google.com/file/d/${a.drive_id}/preview`);

      return `
        <div class="apostila-item" id="apostila-${i}">
          <h3>${escaparHTML(a.titulo)}</h3>
          <a href="${linkVer}" rel="noopener" target="_blank" class="btn-primary">
            ${a.pdf_url ? 'Abrir PDF ↗' : 'Abrir no Drive ↗'}
          </a>
          <iframe class="drive-preview" src="${linkPreview}" allow="autoplay"></iframe>
        </div>`;
    })
    .join('');
}

// ===== ADMINISTRAÇÃO DIRETA DE APOSTILAS NO SUPABASE =====
const MAPA = {
  'Matemática': {
    'Aritmética': 'materias/mat-aritmetica.html',
    'Álgebra': 'materias/mat-algebra.html',
    'Geometria': 'materias/mat-geometria.html',
    'Matemática Discreta': 'materias/mat-discreta.html',
    'Cálculo': 'materias/mat-calculo.html',
    'Estatística': 'materias/mat-estatistica.html',
  },
  'Física': {
    'Mecânica Clássica': 'materias/fis-mecanica.html',
    'Termodinâmica e Ondas': 'materias/fis-termo-ondas.html',
    'Eletromagnetismo': 'materias/fis-eletromagnetismo.html',
    'Física Moderna': 'materias/fis-moderna.html',
  },
  'Química': {
    'Físico-Química': 'materias/qui-fisico-quimica.html',
    'Química Geral e Inorgânica': 'materias/qui-geral-inorganica.html',
    'Química Orgânica': 'materias/qui-organica.html',
  },
  'Provas Resolvidas': {
    'Provas Colégio Naval': 'provas/provas-colegio-naval.html',
    'Provas EFOMM': 'provas/provas-efomm.html',
    'Provas AFA': 'provas/provas-afa.html',
    'Provas ITA': 'provas/provas-ita.html',
    'Provas IME': 'provas/provas-ime.html',
    'Provas ESPCEX': 'provas/provas-espcex.html',
    'Provas EPCAR': 'provas/provas-epcar.html',
  }
};

async function protegerAdmin() {
  if (!window.location.pathname.includes('admin')) return;
  const { data: { user } } = await db.auth.getUser();
  if (!user) {
    alert('Acesso restrito! Faça login para continuar.');
    window.location.href = 'login.html';
    return;
  }

  let ehAdmin = (user.id === ADMIN_ID);
  if (!ehAdmin) {
    const { data: adminRow } = await db
      .from('admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();
    ehAdmin = Boolean(adminRow);
  }

  if (!ehAdmin) {
    alert('Acesso restrito a administradores.');
    window.location.href = '../index.html';
    return;
  }
  montarSelectAssuntos();
}

function montarSelectAssuntos() {
  const sel = document.getElementById('assuntoSel');
  if (!sel) return;
  sel.innerHTML = '<option value="">Selecione matéria e assunto...</option>';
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
    const opt = sel.selectedOptions[0];
    const info = document.getElementById('arquivoInfo');
    if (info) {
      info.textContent = opt && opt.dataset.arquivo ? `Página no site: pages/${opt.dataset.arquivo}` : '';
    }
    const val = sel.value;
    if (val) {
      const [, assunto] = val.split('||');
      listarApostilasAdmin(assunto);
    } else {
      const container = document.getElementById('listaAdmin');
      if (container) container.innerHTML = '';
    }
  });
}

// Extrai o ID do Drive de um link ou aceita o ID puro
function extrairId(texto) {
  texto = texto.trim();
  const m = texto.match(/\/d\/([a-zA-Z0-9_-]+)/) || texto.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : texto;
}

// Salva apostila diretamente no Supabase (suporta PDF anexado ou link do Drive)
async function salvarApostilaBanco() {
  const sel = document.getElementById('assuntoSel');
  const nome = document.getElementById('nome').value.trim();
  const linkRaw = document.getElementById('link') ? document.getElementById('link').value.trim() : '';
  const fileInput = document.getElementById('arquivoPdf');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  const msg = document.getElementById('mensagem');
  const btn = document.getElementById('btnSalvar');

  if (!sel.value) {
    msg.textContent = 'Selecione a matéria e o assunto.';
    msg.style.color = '#ff8080';
    return;
  }
  if (!nome) {
    msg.textContent = 'Preencha o nome da apostila.';
    msg.style.color = '#ff8080';
    return;
  }
  if (!file && !linkRaw) {
    msg.textContent = 'Anexe um arquivo PDF ou informe o link/ID do Google Drive.';
    msg.style.color = '#ff8080';
    return;
  }

  const [materia, assunto] = sel.value.split('||');

  if (btn) btn.disabled = true;

  let pdf_url = null;
  let drive_id = null;

  if (file) {
    msg.textContent = 'Enviando arquivo PDF...';
    msg.style.color = '#c4b5fd';

    const extensao = file.name.split('.').pop();
    const nomeLimpo = file.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const caminho = `${Date.now()}_${nomeLimpo}.${extensao}`;

    const { error: upErr } = await db.storage
      .from('apostilas')
      .upload(caminho, file, { contentType: 'application/pdf', upsert: true });

    if (upErr) {
      if (btn) btn.disabled = false;
      msg.textContent = 'Erro ao enviar PDF: ' + upErr.message;
      msg.style.color = '#ff8080';
      return;
    }

    const { data: pubData } = db.storage.from('apostilas').getPublicUrl(caminho);
    pdf_url = pubData.publicUrl;
    drive_id = caminho;
  } else {
    drive_id = extrairId(linkRaw);
  }

  msg.textContent = 'Salvando no acervo...';
  msg.style.color = '#c4b5fd';

  // Obter próxima ordem
  const { data: ultimas } = await db
    .from('apostilas')
    .select('ordem')
    .eq('assunto', assunto)
    .order('ordem', { ascending: false })
    .limit(1);

  const novaOrdem = (ultimas && ultimas.length > 0) ? (ultimas[0].ordem + 1) : 0;

  const { error } = await db.from('apostilas').insert({
    materia,
    assunto,
    titulo: nome,
    drive_id: drive_id || 'pdf',
    pdf_url,
    ordem: novaOrdem
  });

  if (btn) btn.disabled = false;

  if (error) {
    msg.textContent = 'Erro ao salvar: ' + error.message;
    msg.style.color = '#ff8080';
  } else {
    msg.textContent = file ? 'PDF enviado e publicado com sucesso!' : 'Apostila cadastrada com sucesso!';
    msg.style.color = '#4ade80';
    document.getElementById('nome').value = '';
    if (document.getElementById('link')) document.getElementById('link').value = '';
    if (fileInput) fileInput.value = '';
    const labelFile = document.getElementById('nomeArquivoPdf');
    if (labelFile) labelFile.textContent = 'Nenhum arquivo selecionado';
    listarApostilasAdmin(assunto);
  }
}

// Lista as apostilas cadastradas com botão para exclusão direta
async function listarApostilasAdmin(assunto) {
  const container = document.getElementById('listaAdmin');
  if (!container) return;
  container.innerHTML = '<p class="dica">Carregando acervo deste assunto...</p>';

  const { data, error } = await db
    .from('apostilas')
    .select('*')
    .eq('assunto', assunto)
    .order('ordem', { ascending: true })
    .order('criado_em', { ascending: true });

  if (error) {
    container.innerHTML = `<p style="color:#ff8080;">Erro: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = '<p class="dica" style="margin-top:1rem;">Nenhuma apostila cadastrada ainda neste assunto.</p>';
    return;
  }

  container.innerHTML = `
    <h3 style="font-family:'Cormorant Garamond', Georgia, serif; font-size:1.35rem; margin:1.75rem 0 0.85rem; color:#f4f2f8;">
      Apostilas Cadastradas em ${escaparHTML(assunto)} (${data.length})
    </h3>
    <div style="display:flex; flex-direction:column; gap:0.6rem;">
      ${data.map((a, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#0b0a0f; border:1px solid rgba(255,255,255,0.1); padding:0.85rem 1rem; border-radius:2px;">
          <div>
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <strong style="font-size:0.92rem; color:#fff;">${i+1}. ${escaparHTML(a.titulo)}</strong>
              ${a.pdf_url ? '<span style="font-size:0.62rem; background:#3b2d54; color:#c4b5fd; padding:0.15rem 0.4rem; border-radius:2px; font-weight:600;">PDF ANEXADO</span>' : '<span style="font-size:0.62rem; background:#1c2738; color:#93c5fd; padding:0.15rem 0.4rem; border-radius:2px; font-weight:600;">GOOGLE DRIVE</span>'}
            </div>
            <div style="font-size:0.75rem; color:#888; margin-top:3px;">
              ${a.pdf_url ? `<a href="${a.pdf_url}" target="_blank" style="color:#c4b5fd; text-decoration:underline;">Ver arquivo PDF</a>` : `ID: ${escaparHTML(a.drive_id)}`}
            </div>
          </div>
          <button type="button" class="btn-danger" style="margin-top:0; padding:0.45rem 0.85rem;" onclick="removerApostilaBanco('${a.id}', '${escaparHTML(assunto)}')">
            Excluir
          </button>
        </div>
      `).join('')}
    </div>
  `;
}

// Remove do Supabase
async function removerApostilaBanco(id, assunto) {
  if (!confirm('Deseja realmente remover esta apostila do banco?')) return;
  const msg = document.getElementById('mensagem');
  msg.textContent = 'Removendo...';
  msg.style.color = '#c4b5fd';

  const { error } = await db.from('apostilas').delete().eq('id', id);
  if (error) {
    msg.textContent = 'Erro ao remover: ' + error.message;
    msg.style.color = '#ff8080';
  } else {
    msg.textContent = 'Apostila removida com sucesso!';
    msg.style.color = '#4ade80';
    listarApostilasAdmin(assunto);
  }
}

protegerAdmin();
