const materias = [
  { nome: 'Matemática', qtd: 12, link: 'pages/materias/matematica.html', rotulo: 'apostilas' },
  { nome: 'Física', qtd: 8, link: 'pages/materias/fisica.html', rotulo: 'apostilas' },
  { nome: 'Química', qtd: 6, link: 'pages/materias/quimica.html', rotulo: 'apostilas' },
  { nome: 'Provas Resolvidas', qtd: 7, link: 'pages/provas/provas.html', rotulo: 'bancas militares' },
];

const revistas = [
  {
    edicao: '1ª Edição · Agosto 2026',
    titulo: 'Revista Lemma',
    img: 'assets/RevistaLemma.jpeg',
    link: 'pages/revista.html',
    descricao:
      'Dedicada à Matemática e à Física de alto nível, a Revista Lemma reúne teoria construída passo a passo, demonstrações formais e problemas clássicos. Do fundamento ao rigor do ITA, do IME e das Olimpíadas Científicas, com cada resultado demonstrado com clareza formativa.',
    citacao: '“A excelência é uma corrida sem linha de chegada.”',
    autorCitacao: 'Prof. Antônio Carlos — Ciência, Matemática, Educação e Estratégia',
    complemento: 'Teoria selecionada, técnicas de resolução e problemas propostos comentados.',
    tagBox: 'Edição Especial #01',
    statusBox: 'Reúne <strong>3 pilares</strong> centrais: Matemática, Física e Problemas Olímpicos.',
    notaBox: 'Inclui MMC e MDC, Análise Combinatória, Raio de Curvatura, Campos Elétricos por Integrais e Energia no MHS.',
    rodape: 'Acesso aberto · Leitura completa e demonstrações disponíveis no acervo — Edição #01',
  },
];

document.getElementById('materiasGrid').innerHTML = materias
  .map((m, idx) => `
    <a href="${m.link}" rel="noopener" class="card">
      <div>
        <span class="card-index">0${idx + 1} · Acervo</span>
        <h3>${m.nome}</h3>
        <p class="qtd">${m.qtd} ${m.rotulo || 'apostilas'}</p>
      </div>
      <span class="acessar">Acessar matéria <span>→</span></span>
    </a>`).join('');

document.getElementById('revistaGrid').innerHTML = revistas
  .map((r) => `
    <div class="revista-showcase">
      <div class="revista-visual-col">
        <a href="${r.link}" class="revista-mockup-scene" id="revistaMockupScene" aria-label="Abrir experiência 3D da ${r.titulo}">
          <div class="revista-book-3d" id="revistaBook3d">
            <div class="mockup-face-back"></div>
            <div class="mockup-face-spine">
              <span>Revista Lemma · 1ª Edição · 2026</span>
            </div>
            <div class="mockup-face-pages-right"></div>
            <div class="mockup-face-pages-top"></div>
            <div class="mockup-face-pages-bottom"></div>
            <div class="mockup-face-front">
              <img src="${r.img}" alt="Capa da ${r.titulo}">
            </div>
          </div>
          <div class="mockup-floor-shadow"></div>
          <span class="mockup-click-hint">Clique para explorar em 3D →</span>
        </a>
      </div>

      <div class="revista-content-col">
        <span class="editorial-kicker">Publicação Autoral · ${r.edicao}</span>
        <h2 class="revista-title">${r.titulo}</h2>
        <p class="revista-description">${r.descricao}</p>

        <div class="revista-stats-row">
          <div class="revista-stat-item">
            <span class="revista-stat-num">01ª</span>
            <span class="revista-stat-label">Edição Publicada</span>
          </div>
          <div class="revista-stat-item">
            <span class="revista-stat-num">3</span>
            <span class="revista-stat-label">Eixos Temáticos</span>
          </div>
          <div class="revista-stat-item">
            <span class="revista-stat-num">ITA · IME</span>
            <span class="revista-stat-label">Rigor &amp; Olimpíadas</span>
          </div>
        </div>

        <div class="revista-highlight-block">
          <p class="revista-highlight-main">${r.citacao}</p>
          <p class="revista-highlight-sub">${r.autorCitacao}</p>
          <p class="revista-highlight-extra">${r.complemento}</p>
        </div>

        <div class="revista-edition-box">
          <span class="revista-edition-tag">${r.tagBox}</span>
          <p class="revista-edition-status">${r.statusBox}</p>
          <div class="revista-edition-bar">
            <div class="revista-edition-bar-fill"></div>
          </div>
          <p class="revista-edition-note">${r.notaBox}</p>
        </div>

        <div class="revista-actions-row">
          <a href="${r.link}" rel="noopener" class="btn-solid">
            Ler a Edição #01 <span>→</span>
          </a>
          <a href="${r.link}" rel="noopener" class="btn-text-link">
            Conhecer a edição <span>→</span>
          </a>
        </div>

        <p class="revista-footnote">${r.rodape}</p>
      </div>
    </div>`).join('');

const anoEl = document.getElementById('ano');
if (anoEl) anoEl.textContent = new Date().getFullYear();

const hamburguer = document.getElementById('hamburguer');
const mobileMenu = document.getElementById('mobileMenu');
if (hamburguer && mobileMenu) {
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
}

// Harmonious Galois Eye-Tracking in Hero Section (using real engraved iris layers)
(function initGaloisEyes() {
  const artwork = document.getElementById('galoisArtwork');
  const eyeLeft = document.getElementById('galoisEyeLeft');
  const eyeRight = document.getElementById('galoisEyeRight');
  if (!artwork || !eyeLeft || !eyeRight) return;

  // Anatomical travel limits (in 896x1200 engraving coordinate units)
  const MAX_X = 11.5;
  const MAX_Y = 4.8;

  let targetDx = 0;
  let targetDy = 0;
  let currDx = 0;
  let currDy = 0;
  let targetHeadX = 0;
  let targetHeadY = 0;
  let currHeadX = 0;
  let currHeadY = 0;

  window.addEventListener(
    'mousemove',
    (e) => {
      const rect = artwork.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // Midpoint between Galois's eyes in viewport coordinates
      const eyesCenterX = rect.left + rect.width * (408.5 / 896);
      const eyesCenterY = rect.top + rect.height * (493.0 / 1200);

      const vx = e.clientX - eyesCenterX;
      const vy = e.clientY - eyesCenterY;
      const dist = Math.hypot(vx, vy) || 1;

      const factor = Math.min(1, dist / 280);
      const nx = (vx / dist) * factor;
      const ny = (vy / dist) * factor;

      targetDx = nx * MAX_X;
      targetDy = ny * MAX_Y;

      targetHeadX = nx * 2.0;
      targetHeadY = ny * 1.2;
    },
    { passive: true }
  );

  function updateGaze() {
    currDx += (targetDx - currDx) * 0.11;
    currDy += (targetDy - currDy) * 0.11;
    currHeadX += (targetHeadX - currHeadX) * 0.05;
    currHeadY += (targetHeadY - currHeadY) * 0.05;

    const dx = currDx.toFixed(2);
    const dy = currDy.toFixed(2);

    eyeLeft.setAttribute('transform', `translate(${dx}, ${dy})`);
    eyeRight.setAttribute('transform', `translate(${dx}, ${dy})`);
    artwork.style.transform = `translate3d(${currHeadX.toFixed(2)}px, ${currHeadY.toFixed(2)}px, 0)`;

    requestAnimationFrame(updateGaze);
  }

  requestAnimationFrame(updateGaze);
})();

// Interactive 3D Mouse Tilt on the Revista Lemma Mockup in Home
(function initRevistaMockupTilt() {
  const scene = document.getElementById('revistaMockupScene');
  const book = document.getElementById('revistaBook3d');
  if (!scene || !book) return;

  scene.addEventListener('mousemove', (e) => {
    const rect = scene.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;  // [-0.5, 0.5]
    const ny = (e.clientY - rect.top) / rect.height - 0.5;  // [-0.5, 0.5]
    const rotY = -18 + nx * 26;
    const rotX = 5 - ny * 18;
    const rotZ = -1.5 + nx * 4;
    book.style.transition = 'transform 0.12s ease-out';
    book.style.transform = `rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) translateY(-6px)`;
  });

  scene.addEventListener('mouseleave', () => {
    book.style.transition = 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)';
    book.style.transform = 'rotateY(-26deg) rotateX(7deg) rotateZ(-2.5deg)';
  });
})();

