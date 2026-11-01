const materias = [
  { nome: 'Matemática', cor: 'linear-gradient(135deg,#9333ea,#d946ef)', qtd: 12, link: 'matematica.html' },
  { nome: 'Física', cor: 'linear-gradient(135deg,#7c3aed,#a855f7)', qtd: 8, link: 'fisica.html' },
  { nome: 'Química', cor: 'linear-gradient(135deg,#4f46e5,#7c3aed)', qtd: 6, link: 'quimica.html' },
  { nome: 'Provas Resolvidas', cor: 'linear-gradient(135deg,#0ea5e9,#6366f1)', qtd: 0, link: 'provas.html', rotulo: 'provas' },
];


const revistas = [
  { titulo: 'Revista LEMMA edição #01', img: 'RevistaLemma.jpeg', data: 'Agosto 2026', link: 'revista.html' },
];
document.getElementById('materiasGrid').innerHTML = materias
  .map((m) => `
    <a href="${m.link}"  rel="noopener" class="card">
      <div class="card-icon" style="background:${m.cor}"></div>
      <h3>${m.nome}</h3>
      <p class="qtd">${m.qtd} ${m.rotulo || 'apostilas'}</p>
      <span class="acessar">Acessar →</span>
    </a>`).join('');



document.getElementById('revistaGrid').innerHTML = revistas
  .map((r) => `
    <div class="revista-card">
      <div class="revista-capa">
        <img src="${r.img}" alt="${r.titulo}">
        <span class="revista-tag">Revista</span>
      </div>
      <div class="revista-info">
        <h3>${r.titulo}</h3>
        <p class="revista-data">${r.data}</p>
        <a href="${r.link}"  rel="noopener" class="acessar">Saber mais →</a>
      </div>
    </div>`).join('');

const hamburguer = document.getElementById('hamburguer');
const mobileMenu = document.getElementById('mobileMenu');
hamburguer.addEventListener('click', () => {
  hamburguer.classList.toggle('active');
  mobileMenu.classList.toggle('open');
});
mobileMenu.querySelectorAll('a').forEach((l) =>
  l.addEventListener('click', () => {
    hamburguer.classList.remove('active');
    mobileMenu.classList.remove('open');
  })
);
