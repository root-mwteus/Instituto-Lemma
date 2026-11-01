function formatarTempo(seg) {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

const medalhas = ['🥇', '🥈', '🥉'];

async function carregarRanking() {
  const lista = document.getElementById('lista');

  // Só quem tem conta acessa o ranking
  const { data: { user } } = await db.auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }

  const { data, error } = await db.rpc('ranking_top10');

  if (error) {
    lista.innerHTML = `<p class="vazio">Erro ao carregar: ${error.message}</p>`;
    return;
  }
  if (!data || data.length === 0) {
    lista.innerHTML = `<p class="vazio">Ninguém estudou ainda. Seja o primeiro! 🚀</p>`;
    return;
  }

  lista.innerHTML = data.map((aluno, i) => {
    const foto = aluno.avatar || 'https://via.placeholder.com/42?text=%F0%9F%91%A4';
    const pos = i < 3 ? medalhas[i] : (i + 1);
    const classe = i < 3 ? `top${i + 1}` : '';
    return `
      <div class="linha ${classe}">
        <span class="pos">${pos}</span>
        <img class="foto" src="${foto}" alt="">
        <span class="nome">${aluno.nome}</span>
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
