function escapar(txt = '') {
  const div = document.createElement('div');
  div.textContent = txt;
  return div.innerHTML;
}

function formatarTempo(seg) {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

const medalhas = ['I', 'II', 'III'];

async function carregarRanking() {
  const lista = document.getElementById('lista');

  // Só quem tem conta acessa o ranking
  const { data: { user } } = await db.auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }

  const { data, error } = await db.rpc('ranking_top10');

  if (error) {
    lista.innerHTML = `<p class="vazio">Erro ao carregar: ${escapar(error.message)}</p>`;
    return;
  }
  if (!data || data.length === 0) {
    lista.innerHTML = `<p class="vazio">Ninguém estudou ainda. Seja o primeiro.</p>`;
    return;
  }

  lista.innerHTML = data.map((aluno, i) => {
    const foto = aluno.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%2316131f'/%3E%3Ccircle cx='20' cy='15' r='6' fill='%23c4b5fd'/%3E%3Cpath d='M9 34c0-6 5-10 11-10s11 4 11 10' fill='%23c4b5fd'/%3E%3C/svg%3E";
    const pos = i < 3 ? medalhas[i] : (i + 1);
    const classe = i < 3 ? `top${i + 1}` : '';
    return `
      <div class="linha ${classe}">
        <span class="pos">${pos}</span>
        <img class="foto" src="${foto}" alt="">
        <span class="nome">${escapar(aluno.nome || 'Aluno')}</span>
        <span class="tempo">${formatarTempo(aluno.total_segundos)}</span>
      </div>`;
  }).join('');
}

carregarRanking();

// Atualiza o ranking em tempo real ao salvar/alterar sessões
db.channel('ranking-live')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'sessoes_estudo' },
    () => carregarRanking())
  .subscribe();
