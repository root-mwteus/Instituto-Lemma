import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import imageCompression from 'https://cdn.jsdelivr.net/npm/browser-image-compression@2.0.2/+esm';

const SUPABASE_URL = 'https://xtmnwjiqmesvmdgfvpkk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__zF0cmbP4XPdQAnLjIz4rw_HKa95Gi5';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.getElementById('form-questao');
const msg = document.getElementById('mensagem');
const inputImagem = document.getElementById('imagem');
const preview = document.getElementById('preview');

// Pré-visualização da imagem
inputImagem.addEventListener('change', () => {
  const file = inputImagem.files[0];
  if (file) {
    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';
  } else {
    preview.style.display = 'none';
  }
});

// 🔀 Alternância de tipo de questão
const tipoSel      = document.getElementById('tipo');
const blocoAlts    = document.getElementById('bloco-alternativas');
const blocoCorreta = document.getElementById('bloco-correta');
const blocoVF      = document.getElementById('bloco-vf');
const blocoDisc    = document.getElementById('bloco-discursiva');
const blocoSoma    = document.getElementById('bloco-somatorio');
const linhaE       = document.getElementById('linhaE');
const optE         = document.querySelector('#correta option[value="E"]');

function atualizarTipo() {
  const t = tipoSel.value;
  [blocoAlts, blocoCorreta, blocoVF, blocoDisc, blocoSoma].forEach(el => el.style.display = 'none');

  if (t === '5alt' || t === '4alt') {
    blocoAlts.style.display = 'grid';
    blocoCorreta.style.display = 'flex';
    const tem5 = t === '5alt';
    linhaE.style.display = tem5 ? 'flex' : 'none';
    optE.style.display   = tem5 ? 'block' : 'none';
    if (!tem5 && document.getElementById('correta').value === 'E') {
      document.getElementById('correta').value = 'A';
    }
  } else if (t === 'vf') {
    blocoVF.style.display = 'flex';
  } else if (t === 'discursiva') {
    blocoDisc.style.display = 'flex';
  } else if (t === 'somatorio') {
    blocoSoma.style.display = 'block';
  }
}
tipoSel.addEventListener('change', atualizarTipo);
atualizarTipo();

// Soma dinâmica no somatório
const checksSoma = document.querySelectorAll('#checks-somatorio input[type="checkbox"]');
const somaResultado = document.getElementById('soma-resultado');
checksSoma.forEach(chk => chk.addEventListener('change', () => {
  const soma = [...checksSoma]
    .filter(c => c.checked)
    .reduce((acc, c) => acc + Number(c.dataset.valor), 0);
  somaResultado.textContent = soma;
}));

// 🔒 Verifica login + admin
async function verificarAcesso() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    alert('Você precisa estar logado.');
    window.location.href = 'login.html';
    return;
  }

  const { data: admin } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (!admin) {
    alert('Acesso restrito a administradores.');
    window.location.href = 'index.html';
    return;
  }

  form.style.display = 'flex';
}

verificarAcesso();

// 🗜️ Comprime a imagem antes do upload
async function comprimirImagem(file) {
  const opcoes = {
    maxSizeMB: 0.15,
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    fileType: 'image/webp',
  };
  try {
    return await imageCompression(file, opcoes);
  } catch (err) {
    console.warn('Falha ao comprimir, enviando original:', err);
    return file;
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.textContent = 'Salvando...';
  msg.className = '';

  let imagem_url = null;

  // Upload da imagem (comprimida), se houver
  const file = inputImagem.files[0];
  if (file) {
    msg.textContent = 'Comprimindo imagem...';
    const comprimida = await comprimirImagem(file);

    msg.textContent = 'Enviando imagem...';
    const nome = `${Date.now()}.webp`;
    const { error: upErr } = await supabase
      .storage
      .from('questoes')
      .upload(nome, comprimida, { contentType: 'image/webp' });

    if (upErr) {
      msg.textContent = 'Erro ao enviar imagem: ' + upErr.message;
      msg.className = 'erro';
      return;
    }

    const { data: pub } = supabase.storage.from('questoes').getPublicUrl(nome);
    imagem_url = pub.publicUrl;
  }

  const anoValor = document.getElementById('ano').value;
  const tipo = tipoSel.value;

  const questao = {
    instituicao: document.getElementById('instituicao').value.trim() || null,
    ano: anoValor ? parseInt(anoValor, 10) : null,
    materia: document.getElementById('materia').value.trim(),
    assunto: document.getElementById('assunto').value.trim(),
    enunciado: document.getElementById('enunciado').value.trim(),
    imagem_url,
    tipo,
    explicacao: document.getElementById('explicacao').value.trim(),
    dificuldade: document.getElementById('dificuldade').value,
    alternativas: null,
    correta: null,
  };

  if (tipo === '5alt' || tipo === '4alt') {
    const letras = tipo === '5alt' ? ['A','B','C','D','E'] : ['A','B','C','D'];
    const alts = {};
    letras.forEach(l => alts[l] = document.getElementById('alt' + l).value.trim());
    questao.alternativas = alts;
    questao.correta = document.getElementById('correta').value;

  } else if (tipo === 'vf') {
    questao.correta = document.getElementById('respostaVF').value;

  } else if (tipo === 'discursiva') {
    questao.correta = document.getElementById('respostaDiscursiva').value.trim();

  } else if (tipo === 'somatorio') {
    const afirmativas = {};
    document.querySelectorAll('.soma-texto').forEach(inp => {
      if (inp.value.trim()) afirmativas[inp.dataset.valor] = inp.value.trim();
    });
    questao.alternativas = afirmativas;
    questao.correta = String(somaResultado.textContent);
  }

  const { error } = await supabase.from('questoes').insert(questao);

  if (error) {
    msg.textContent = 'Erro ao salvar: ' + error.message;
    msg.className = 'erro';
  } else {
    msg.textContent = '✅ Questão salva com sucesso!';
    msg.className = 'ok';
    form.reset();
    preview.style.display = 'none';
    atualizarTipo();
    somaResultado.textContent = '0';
  }
});
