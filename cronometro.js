let segundos = 0;
let rodando = false;
let intervalo = null;
let sessaoId = null;

const display = document.getElementById('display');
const btnPlay = document.getElementById('btnPlay');
const btnStop = document.getElementById('btnStop');
const msg = document.getElementById('msg');

function formatar(s) {
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const seg = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${seg}`;
}

function toggle() {
  if (rodando) {
    clearInterval(intervalo);
    rodando = false;
    btnPlay.textContent = 'Continuar';
  } else {
    rodando = true;
    btnPlay.textContent = 'Pausar';
    btnStop.disabled = false;
    intervalo = setInterval(async () => {
      segundos++;
      display.textContent = formatar(segundos);
      if (segundos % 30 === 0) {
        await salvarParcial();
      }
    }, 1000);
  }
}

async function salvarParcial() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  const materia = document.getElementById('materia').value;

  if (!sessaoId) {
    const { data } = await db.from('sessoes_estudo')
      .insert({ user_id: user.id, materia, segundos })
      .select('id').single();
    if (data) sessaoId = data.id;
  } else {
    await db.from('sessoes_estudo')
      .update({ segundos }).eq('id', sessaoId);
  }
}

async function parar() {
  clearInterval(intervalo);
  rodando = false;

  if (segundos < 10) {
    msg.textContent = 'Sessão muito curta, não foi salva.';
    msg.style.color = '#ff8080';
    resetar();
    return;
  }

  const { data: { user } } = await db.auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }

  let error;
  if (sessaoId) {
    ({ error } = await db.from('sessoes_estudo')
      .update({ segundos }).eq('id', sessaoId));
  } else {
    const materia = document.getElementById('materia').value;
    ({ error } = await db.from('sessoes_estudo')
      .insert({ user_id: user.id, materia, segundos }));
  }

  if (error) {
    msg.textContent = 'Erro ao salvar: ' + error.message;
    msg.style.color = '#ff8080';
  } else {
    msg.textContent = `✅ Sessão de ${Math.round(segundos / 60)}min salva!`;
    msg.style.color = '#4ade80';
    carregarHoje();
  }
  resetar();
}

function resetar() {
  segundos = 0;
  sessaoId = null;
  display.textContent = '00:00:00';
  btnPlay.textContent = 'Iniciar';
  btnStop.disabled = true;
}

async function carregarHoje() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;

  const inicioDia = new Date();
  inicioDia.setHours(0, 0, 0, 0);

  const { data } = await db.from('sessoes_estudo')
    .select('segundos')
    .eq('user_id', user.id)
    .gte('criado_em', inicioDia.toISOString());

  const total = (data || []).reduce((soma, r) => soma + r.segundos, 0);
  document.getElementById('hoje').innerHTML =
    `Hoje: <b>${Math.round(total / 60)}min</b>`;
}

carregarHoje();
