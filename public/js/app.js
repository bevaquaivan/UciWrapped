// ==========================================================================
// Uciron TCG Wrapped 2026 — Controlador Principal (100% Frontend)
// ==========================================================================

import { searchCards, fetchCardDetails, readUploadedImage, loadSets } from './tcgdex.js';
import { renderAllWrappedDesigns } from './wrapped-renderer.js';
import { createZipBlob } from './zip.js';

const STORAGE_KEY = 'uciron_wrapped_2026_draft_v2';
const TOTAL_STEPS = 7;

// --------------------------------------------------------------------------
// Catálogos de respuestas (español rioplatense natural · Temporada 2026)
// --------------------------------------------------------------------------
const JOIN_MONTHS = [
  { id: 'enero', label: 'Enero', full: 'Enero 2026', short: 'Ene 2026', months: 12, sub: 'Desde el inicio' },
  { id: 'febrero', label: 'Febrero', full: 'Febrero 2026', short: 'Feb 2026', months: 11 },
  { id: 'marzo', label: 'Marzo', full: 'Marzo 2026', short: 'Mar 2026', months: 10 },
  { id: 'abril', label: 'Abril', full: 'Abril 2026', short: 'Abr 2026', months: 9 },
  { id: 'mayo', label: 'Mayo', full: 'Mayo 2026', short: 'May 2026', months: 8 },
  { id: 'junio', label: 'Junio', full: 'Junio 2026', short: 'Jun 2026', months: 7 },
  { id: 'julio', label: 'Julio', full: 'Julio 2026', short: 'Jul 2026', months: 6 },
  { id: 'agosto', label: 'Agosto', full: 'Agosto 2026', short: 'Ago 2026', months: 5 },
  { id: 'septiembre', label: 'Septiembre', full: 'Septiembre 2026', short: 'Sep 2026', months: 4 },
  { id: 'octubre', label: 'Octubre', full: 'Octubre 2026', short: 'Oct 2026', months: 3 },
  { id: 'noviembre', label: 'Noviembre', full: 'Noviembre 2026', short: 'Nov 2026', months: 2 },
  { id: 'diciembre', label: 'Diciembre', full: 'Diciembre 2026', short: 'Dic 2026', months: 1 },
];

const PACK_OPTIONS = [
  { id: '0', label: '0 sobres', sub: 'Team Singles puro', shortSub: 'Team Singles' },
  { id: '5+', label: 'Más de 5 sobres', sub: 'Aperturas tranqui durante el año', shortSub: 'Ritmo tranqui' },
  { id: '10+', label: 'Más de 10 sobres', sub: 'Buen ritmo de aperturas', shortSub: 'Buen ritmo' },
  { id: '20+', label: 'Más de 20 sobres', sub: 'Adrenalina pura abriendo sobres', shortSub: 'Modo Ripper' },
  { id: '50+', label: 'Más de 50 sobres', sub: 'Cada set nuevo pasó por tus manos', shortSub: 'Imparable' },
];

const HOW_GOT_OPTIONS = [
  { id: 'sobre', label: 'En un sobre' },
  { id: 'intercambio', label: 'Intercambio' },
  { id: 'single', label: 'Compra / Single' },
  { id: 'sorteo', label: 'Sorteo / Regalo' },
];

const PROFILE_OPTIONS = [
  { id: 'coleccionista', label: 'Coleccionista', sub: 'Carpetas, artes alternativos y sets' },
  { id: 'jugador', label: 'Jugador / Torneo', sub: 'Mazos armados y Pokéjuntadas' },
  { id: 'cazador', label: 'Cazador de Hits', sub: 'La emoción de abrir sobres' },
  { id: 'trader', label: 'Inversor / Trade', sub: 'Canjes, singles y oportunidades' },
];

// Expansiones oficiales de Pokémon TCG lanzadas durante 2026
const HATER_OPTION = 'No me gustó ninguna, soy re hater';
const FAV_SET_OPTIONS = [
  'Ascended Heroes',
  'Perfect Order',
  'Chaos Rising',
  'Pitch Black',
  '30th Celebration',
  'Delta Reign',
  HATER_OPTION,
];

const MOMENT_OPTIONS = [
  { id: 'comunidad', label: 'Conocer y ser parte de la mejor comunidad de la isla' },
  { id: 'hit', label: 'Abrir un sobre y compartir el hit en el grupo' },
  { id: 'trade', label: 'Cambiar cartas con la banda de la comunidad' },
  { id: 'juntada', label: 'Las Pokéjuntadas y torneos presenciales' },
  { id: 'whatsapp', label: 'Las charlas, avisos y sorteos de WhatsApp' },
  { id: 'single', label: 'Sumar esa single clave que venía buscando' },
];

// Ejemplo demo listo para probar en 1 clic
const DEMO_STATE = {
  trainerName: 'Iván TCG',
  joinMonth: 'enero',
  packs: '20+',
  bestCard: {
    id: 'sv03.5-199',
    lang: 'en',
    name: 'Charizard ex',
    localId: '199',
    setId: 'sv03.5',
    setName: '151',
    setTotal: '165',
    thumbUrl: 'https://assets.tcgdex.net/en/sv/sv03.5/199/low.webp',
    thumbFallbackUrl: 'https://assets.tcgdex.net/en/sv/sv03.5/199/low.png',
    highUrl: 'https://assets.tcgdex.net/en/sv/sv03.5/199/high.png',
    highWebpUrl: 'https://assets.tcgdex.net/en/sv/sv03.5/199/high.webp',
    rarity: 'Special illustration rare',
    isManual: false,
  },
  howGot: 'sobre',
  wishCard: {
    id: 'swsh7-215',
    lang: 'en',
    name: 'Umbreon VMAX',
    localId: '215',
    setId: 'swsh7',
    setName: 'Evolving Skies',
    setTotal: '203',
    thumbUrl: 'https://assets.tcgdex.net/en/swsh/swsh7/215/low.webp',
    thumbFallbackUrl: 'https://assets.tcgdex.net/en/swsh/swsh7/215/low.png',
    highUrl: 'https://assets.tcgdex.net/en/swsh/swsh7/215/high.png',
    highWebpUrl: 'https://assets.tcgdex.net/en/swsh/swsh7/215/high.webp',
    rarity: 'Secret Rare',
    isManual: false,
  },
  profile: 'coleccionista',
  favSet: 'Delta Reign',
  moment: 'juntada',
};

// --------------------------------------------------------------------------
// Estado de la aplicación
// --------------------------------------------------------------------------
const defaultState = () => ({
  trainerName: '',
  joinMonth: '',
  packs: '',
  bestCard: null,
  howGot: 'sobre',
  wishCard: null,
  profile: '',
  favSet: '',
  moment: '',
});

let state = loadDraft();
let currentStep = 1;
let generatedOutputs = null;
let toastTimer = null;
let autoAdvanceTimer = null;

// Referencias DOM
const screenWelcome = document.getElementById('screenWelcome');
const screenQuiz = document.getElementById('screenQuiz');
const screenResults = document.getElementById('screenResults');

const stepCounter = document.getElementById('stepCounter');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');
const quizError = document.getElementById('quizError');
const prevStepBtn = document.getElementById('prevStepBtn');
const nextStepBtn = document.getElementById('nextStepBtn');
const nextStepLabel = document.getElementById('nextStepLabel');

const trainerNameInput = document.getElementById('trainerNameInput');

const renderLoading = document.getElementById('renderLoading');
const postersGrid = document.getElementById('postersGrid');
const archetypeBanner = document.getElementById('archetypeBanner');
const resultsSubtitle = document.getElementById('resultsSubtitle');
const toastEl = document.getElementById('toast');

// --------------------------------------------------------------------------
// Persistencia ligera de borrador en localStorage
// --------------------------------------------------------------------------
function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

function saveDraft() {
  try {
    const clone = structuredClone(state);
    if (clone.bestCard?.customDataUrl && clone.bestCard.customDataUrl.length > 250000) {
      clone.bestCard.customDataUrl = '';
    }
    if (clone.wishCard?.customDataUrl && clone.wishCard.customDataUrl.length > 250000) {
      clone.wishCard.customDataUrl = '';
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
  } catch {
    // Silenciar si storage está deshabilitado
  }
}

// --------------------------------------------------------------------------
// Cálculo del título de Entrenador 2026
// --------------------------------------------------------------------------
function computeArchetype(s) {
  if (s.packs === '0') {
    return {
      title: 'FRANCOTIRADOR DE SINGLES',
      tagline: 'Cero azar: apuntás directo a la carta exacta.',
    };
  }
  if (s.packs === '50+') {
    return {
      title: 'LEYENDA DEL OVERPRINT',
      tagline: 'Si sale una caja nueva, ya estás abriendo sobres.',
    };
  }
  if (s.joinMonth === 'enero' && s.profile === 'jugador') {
    return {
      title: 'MAESTRO FUNDADOR DE TORNEO',
      tagline: 'Mazo afinado desde el primer mes de Ucirón.',
    };
  }
  if (s.profile === 'jugador') {
    return {
      title: 'ESTRATEGA DE POKÉJUNTADA',
      tagline: 'Cada turno cuenta dentro y fuera de la mesa.',
    };
  }
  if (s.profile === 'trader') {
    return {
      title: 'GUARDIÁN DEL TRADE',
      tagline: 'Ojo clínico para canjes, rarezas y oportunidades.',
    };
  }
  if (s.profile === 'cazador' || s.packs === '20+') {
    return {
      title: 'MAESTRO DEL PULL',
      tagline: 'Naciste para sentir el brillo del último sobre.',
    };
  }
  if (s.joinMonth === 'enero') {
    return {
      title: 'FUNDADOR DE UCIRÓN',
      tagline: 'Desde enero haciendo crecer esta comunidad.',
    };
  }
  return {
    title: 'LEYENDA DEL BINDER',
    tagline: 'Arte impecable y colección armada con pasión.',
  };
}

function buildWrappedPayload(s) {
  const monthObj = JOIN_MONTHS.find((m) => m.id === s.joinMonth) || JOIN_MONTHS[0];
  const packObj = PACK_OPTIONS.find((p) => p.id === s.packs) || PACK_OPTIONS[1];
  const howObj = HOW_GOT_OPTIONS.find((h) => h.id === s.howGot) || HOW_GOT_OPTIONS[0];
  const profObj = PROFILE_OPTIONS.find((p) => p.id === s.profile) || PROFILE_OPTIONS[0];
  const momObj = MOMENT_OPTIONS.find((m) => m.id === s.moment) || MOMENT_OPTIONS[0];
  const archetype = computeArchetype(s);

  const tenureDetail =
    monthObj.id === 'enero'
      ? 'Desde el inicio · 12 meses'
      : monthObj.months === 1
      ? 'Recién llegado'
      : `${monthObj.months} meses en el grupo`;

  const tenureShort =
    monthObj.id === 'enero' ? 'DESDE EL INICIO' : `DESDE ${monthObj.short.toUpperCase()}`;

  const favSetFinal =
    s.favSet === HATER_OPTION ? 'Ninguna (re hater)' : s.favSet || 'Pokémon TCG';

  return {
    trainerName: s.trainerName.trim() || 'Entrenador',
    joinMonthLabel: monthObj.full,
    joinMonthShort: monthObj.short,
    tenureDetail,
    tenureShort,
    packsLabel: packObj.label,
    packsSub: packObj.shortSub,
    bestCard: s.bestCard,
    howGotLabel: howObj.label,
    wishCard: s.wishCard,
    profileLabel: profObj.label,
    favSet: favSetFinal,
    momentLabel: momObj.label,
    archetype,
  };
}

// --------------------------------------------------------------------------
// Navegación entre pantallas y pasos
// --------------------------------------------------------------------------
function showScreen(name) {
  screenWelcome.hidden = name !== 'welcome';
  screenQuiz.hidden = name !== 'quiz';
  screenResults.hidden = name !== 'results';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goToStep(stepNum) {
  clearTimeout(autoAdvanceTimer);
  currentStep = Math.max(1, Math.min(TOTAL_STEPS, stepNum));
  hideError();

  document.querySelectorAll('.quiz-step').forEach((el) => {
    const isTarget = Number(el.dataset.step) === currentStep;
    el.hidden = !isTarget;
    el.classList.toggle('is-active', isTarget);
  });

  const pct = Math.round((currentStep / TOTAL_STEPS) * 100);
  stepCounter.textContent = `${currentStep} / ${TOTAL_STEPS}`;
  progressBar.setAttribute('aria-valuenow', String(pct));
  progressFill.style.width = `${pct}%`;

  prevStepBtn.querySelector('span').textContent = currentStep === 1 ? 'Inicio' : 'Volver';
  nextStepLabel.textContent = currentStep === TOTAL_STEPS ? 'Ver mi resumen' : 'Siguiente';

  if (currentStep === 1) {
    setTimeout(() => trainerNameInput.focus(), 60);
  }
}

function scheduleAutoAdvance(fromStep) {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = setTimeout(() => {
    if (currentStep === fromStep && currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    }
  }, 240);
}

function showError(msg) {
  quizError.textContent = msg;
  quizError.hidden = false;
}

function hideError() {
  quizError.hidden = true;
  quizError.textContent = '';
}

function validateCurrentStep() {
  hideError();
  switch (currentStep) {
    case 1:
      state.trainerName = trainerNameInput.value.trim();
      if (!state.trainerName) {
        showError('Escribí tu nombre o apodo para continuar.');
        trainerNameInput.focus();
        return false;
      }
      return true;
    case 2:
      if (!state.joinMonth) {
        showError('Elegí un mes para continuar.');
        return false;
      }
      return true;
    case 3:
      if (!state.packs) {
        showError('Elegí cuántos sobres abriste este año.');
        return false;
      }
      return true;
    case 4:
      if (!state.bestCard) {
        showError('Elegí tu mejor carta del año (o cargala manualmente).');
        return false;
      }
      return true;
    case 5:
      if (!state.wishCard) {
        showError('Elegí la carta que querés conseguir en 2027 (o cargala manualmente).');
        return false;
      }
      return true;
    case 6:
      if (!state.profile) {
        showError('Elegí el perfil que mejor te representa.');
        return false;
      }
      if (!state.favSet) {
        showError('Elegí tu expansión favorita de 2026.');
        return false;
      }
      return true;
    case 7:
      if (!state.moment) {
        showError('Elegí tu mejor momento del año.');
        return false;
      }
      return true;
    default:
      return true;
  }
}

// --------------------------------------------------------------------------
// Render de grids de opciones
// --------------------------------------------------------------------------
function renderStaticChoices() {
  // Paso 2: Mes de ingreso (auto-avanza al tocar)
  const monthGrid = document.getElementById('joinMonthGrid');
  monthGrid.innerHTML = '';
  JOIN_MONTHS.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-tile${state.joinMonth === m.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.joinMonth === m.id));
    btn.innerHTML = `
      <span class="choice-main">${m.label}</span>
      ${m.sub ? `<span class="choice-sub">${m.sub}</span>` : ''}
    `;
    btn.addEventListener('click', () => {
      state.joinMonth = m.id;
      saveDraft();
      renderStaticChoices();
      hideError();
      scheduleAutoAdvance(2);
    });
    monthGrid.appendChild(btn);
  });

  // Paso 3: Sobres abiertos (auto-avanza al tocar)
  const packsGrid = document.getElementById('packsGrid');
  packsGrid.innerHTML = '';
  PACK_OPTIONS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-tile${state.packs === p.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.packs === p.id));
    btn.innerHTML = `
      <span class="choice-main">${p.label}</span>
      <span class="choice-sub">${p.sub}</span>
    `;
    btn.addEventListener('click', () => {
      state.packs = p.id;
      saveDraft();
      renderStaticChoices();
      hideError();
      scheduleAutoAdvance(3);
    });
    packsGrid.appendChild(btn);
  });

  // Paso 4: Cómo consiguió la carta
  const howGrid = document.getElementById('howGotGrid');
  howGrid.innerHTML = '';
  HOW_GOT_OPTIONS.forEach((h) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-pill${state.howGot === h.id ? ' is-selected' : ''}`;
    btn.textContent = h.label;
    btn.addEventListener('click', () => {
      state.howGot = h.id;
      saveDraft();
      renderStaticChoices();
    });
    howGrid.appendChild(btn);
  });

  // Paso 6: Perfil
  const profileGrid = document.getElementById('profileGrid');
  profileGrid.innerHTML = '';
  PROFILE_OPTIONS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-tile${state.profile === p.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.profile === p.id));
    btn.innerHTML = `
      <span class="choice-main">${p.label}</span>
      <span class="choice-sub">${p.sub}</span>
    `;
    btn.addEventListener('click', () => {
      state.profile = p.id;
      saveDraft();
      renderStaticChoices();
      hideError();
    });
    profileGrid.appendChild(btn);
  });

  // Paso 6: Expansión favorita de 2026
  const favSetGrid = document.getElementById('favSetGrid');
  favSetGrid.innerHTML = '';
  FAV_SET_OPTIONS.forEach((setName) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-pill${state.favSet === setName ? ' is-selected' : ''}`;
    btn.textContent = setName;
    btn.addEventListener('click', () => {
      state.favSet = setName;
      saveDraft();
      renderStaticChoices();
      hideError();
    });
    favSetGrid.appendChild(btn);
  });

  // Paso 7: Mejor momento
  const momentGrid = document.getElementById('momentGrid');
  momentGrid.innerHTML = '';
  MOMENT_OPTIONS.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-tile${state.moment === m.id ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.moment === m.id));
    btn.innerHTML = `<span class="choice-main">${m.label}</span>`;
    btn.addEventListener('click', () => {
      state.moment = m.id;
      saveDraft();
      renderStaticChoices();
      hideError();
    });
    momentGrid.appendChild(btn);
  });
}

// --------------------------------------------------------------------------
// Buscador visual interactivo de cartas
// --------------------------------------------------------------------------
function initCardPicker(pickerEl) {
  const key = pickerEl.dataset.pickerKey;
  const searchInput = pickerEl.querySelector('.search-input');
  const searchBtn = pickerEl.querySelector('[data-action="search"]');
  const langBtns = pickerEl.querySelectorAll('.lang-btn');
  const quickChips = pickerEl.querySelectorAll('.quick-chip');
  const selectedBanner = pickerEl.querySelector('.selected-card-banner');
  const statusEl = pickerEl.querySelector('.picker-status');
  const resultsEl = pickerEl.querySelector('.card-results-grid');
  const toggleManualBtn = pickerEl.querySelector('[data-action="toggle-manual"]');
  const manualPanel = pickerEl.querySelector('.manual-panel');
  const manualName = pickerEl.querySelector('.manual-name');
  const manualSet = pickerEl.querySelector('.manual-set');
  const manualFile = pickerEl.querySelector('.manual-file');
  const manualApply = pickerEl.querySelector('.manual-apply');

  let activeLang = 'en';
  let pendingManualImage = '';
  let searchSeq = 0;

  function renderSelectedBanner() {
    const card = state[key];
    if (!card) {
      selectedBanner.hidden = true;
      selectedBanner.innerHTML = '';
      return;
    }

    const previewSrc = card.customDataUrl || card.thumbFallbackUrl || card.thumbUrl || '';
    const subParts = [card.setName, card.localId ? `#${card.localId}` : ''].filter(Boolean);

    selectedBanner.hidden = false;
    selectedBanner.innerHTML = `
      ${
        previewSrc
          ? `<img src="${escapeAttr(previewSrc)}" alt="${escapeAttr(card.name)}" class="selected-card-thumb" crossorigin="anonymous" />`
          : `<div class="selected-card-thumb" style="display:grid;place-items:center;font-size:0.75rem;color:#e098ff;text-align:center;padding:4px;">Carta</div>`
      }
      <div class="selected-card-info">
        <span class="selected-card-tag">Elegida</span>
        <div class="selected-card-title">${escapeHtml(card.name)}</div>
        <div class="selected-card-meta">${escapeHtml(subParts.join(' · '))}</div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="clear-card">Cambiar</button>
    `;

    selectedBanner.querySelector('[data-action="clear-card"]').addEventListener('click', () => {
      state[key] = null;
      saveDraft();
      renderSelectedBanner();
      resultsEl.querySelectorAll('.card-option').forEach((n) => n.classList.remove('is-selected'));
      searchInput.focus();
    });
  }

  async function runSearch(queryText) {
    const q = (queryText ?? searchInput.value).trim();
    if (q.length < 2) {
      statusEl.hidden = false;
      statusEl.textContent = 'Escribí al menos 2 letras para buscar.';
      resultsEl.innerHTML = '';
      return;
    }

    const reqId = ++searchSeq;
    statusEl.hidden = false;
    statusEl.textContent = `Buscando "${q}"...`;
    resultsEl.innerHTML = '';

    try {
      const cards = await searchCards(q, activeLang);
      if (reqId !== searchSeq) return;

      if (!cards.length) {
        statusEl.textContent = `No encontramos "${q}". Probá cambiar EN/ES o cargala abajo.`;
        return;
      }

      statusEl.textContent = 'Tocá tu carta:';

      const frag = document.createDocumentFragment();
      cards.forEach((card) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `card-option${state[key]?.id === card.id ? ' is-selected' : ''}`;
        btn.innerHTML = `
          <img
            src="${escapeAttr(card.thumbUrl)}"
            alt="${escapeAttr(card.name)}"
            class="card-option-img"
            loading="lazy"
            crossorigin="anonymous"
          />
          <span class="card-option-name">${escapeHtml(card.name)}</span>
          <span class="card-option-set">${escapeHtml(card.setName)}${card.localId ? ` #${escapeHtml(card.localId)}` : ''}</span>
        `;

        const imgEl = btn.querySelector('img');
        imgEl.addEventListener('error', () => {
          if (imgEl.dataset.retried) return;
          imgEl.dataset.retried = '1';
          imgEl.src = card.thumbFallbackUrl;
        });

        btn.addEventListener('click', async () => {
          state[key] = card;
          saveDraft();
          hideError();
          resultsEl.querySelectorAll('.card-option').forEach((n) => n.classList.remove('is-selected'));
          btn.classList.add('is-selected');
          renderSelectedBanner();

          const detailed = await fetchCardDetails(card);
          if (state[key]?.id === detailed.id) {
            state[key] = detailed;
            saveDraft();
            renderSelectedBanner();
          }
        });

        frag.appendChild(btn);
      });

      resultsEl.appendChild(frag);
    } catch {
      if (reqId !== searchSeq) return;
      statusEl.textContent = 'No se pudo buscar ahora. Reintentá o cargala manualmente abajo.';
    }
  }

  let debounceTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const val = searchInput.value.trim();
    if (val.length < 3) return;
    debounceTimer = setTimeout(() => {
      runSearch(val);
    }, 450);
  });

  searchBtn.addEventListener('click', () => {
    clearTimeout(debounceTimer);
    runSearch();
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(debounceTimer);
      searchInput.blur();
      runSearch();
    }
  });

  langBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeLang = btn.dataset.lang;
      langBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (searchInput.value.trim().length >= 2) {
        runSearch();
      }
    });
  });

  quickChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      searchInput.value = chip.dataset.query;
      runSearch(chip.dataset.query);
    });
  });

  toggleManualBtn.addEventListener('click', () => {
    manualPanel.hidden = !manualPanel.hidden;
    if (!manualPanel.hidden) manualName.focus();
  });

  manualFile.addEventListener('change', async () => {
    const file = manualFile.files?.[0];
    if (!file) return;
    try {
      pendingManualImage = await readUploadedImage(file);
      showToast('Foto cargada. Tocá "Usar esta carta".');
    } catch {
      showToast('No se pudo leer esa foto.');
    }
  });

  manualApply.addEventListener('click', () => {
    const name = manualName.value.trim();
    if (!name) {
      showError('Escribí el nombre de la carta.');
      manualName.focus();
      return;
    }
    state[key] = {
      id: `manual-${Date.now()}`,
      lang: activeLang,
      name,
      localId: '',
      setName: manualSet.value.trim() || 'Mi colección',
      customDataUrl: pendingManualImage,
      isManual: true,
    };
    saveDraft();
    hideError();
    renderSelectedBanner();
    manualPanel.hidden = true;
    showToast(`Carta "${name}" guardada.`);
  });

  renderSelectedBanner();

  return { refresh: renderSelectedBanner };
}

// --------------------------------------------------------------------------
// Generación de resultados, descargas y compartir
// --------------------------------------------------------------------------
function revokePreviousOutputs() {
  if (!generatedOutputs) return;
  Object.values(generatedOutputs).forEach((item) => {
    if (item?.url) URL.revokeObjectURL(item.url);
  });
  generatedOutputs = null;
}

async function generateResults(sourceState = state) {
  showScreen('results');
  renderLoading.hidden = false;
  postersGrid.hidden = true;

  const payload = buildWrappedPayload(sourceState);
  archetypeBanner.textContent = `Tu título 2026: ${payload.archetype.title}`;
  resultsSubtitle.textContent = `${payload.trainerName}, elegí tu diseño favorito o descargá los 3 para compartir en WhatsApp.`;

  revokePreviousOutputs();

  try {
    generatedOutputs = await renderAllWrappedDesigns(payload);

    document.getElementById('previewDestello').src = generatedOutputs.destello.url;
    document.getElementById('previewDorada').src = generatedOutputs.dorada.url;
    document.getElementById('previewAnalisis').src = generatedOutputs.analisis.url;

    updateShareButtonsVisibility();
  } catch (err) {
    console.error(err);
    showToast('Hubo un problema al armar las imágenes. Probá nuevamente.');
  } finally {
    renderLoading.hidden = true;
    postersGrid.hidden = false;
  }
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function canShareFiles(files) {
  try {
    return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files });
  } catch {
    return false;
  }
}

function updateShareButtonsVisibility() {
  if (!generatedOutputs) return;
  const sampleFile = new File([generatedOutputs.destello.blob], generatedOutputs.destello.filename, { type: 'image/png' });
  const supportsSingle = canShareFiles([sampleFile]);
  const allFiles = Object.values(generatedOutputs).map(
    (o) => new File([o.blob], o.filename, { type: 'image/png' })
  );
  const supportsAll = canShareFiles(allFiles);

  document.getElementById('shareAllBtn').hidden = !supportsAll;
  document.querySelectorAll('[data-share-one]').forEach((btn) => {
    btn.hidden = !supportsSingle;
  });
}

async function shareOutputKeys(keys) {
  if (!generatedOutputs) return;
  const files = keys
    .map((k) => generatedOutputs[k])
    .filter(Boolean)
    .map((o) => new File([o.blob], o.filename, { type: 'image/png' }));

  if (!canShareFiles(files)) {
    showToast('Usá el botón Descargar para guardar tu imagen.');
    return;
  }
  try {
    await navigator.share({
      title: 'Mi Ucirón TCG Wrapped 2026',
      text: 'Mi resumen Pokémon TCG 2026 en Ucirón TCG',
      files,
    });
  } catch (err) {
    if (err?.name !== 'AbortError') {
      showToast('No se pudo abrir compartir.');
    }
  }
}

// --------------------------------------------------------------------------
// Helpers UI
// --------------------------------------------------------------------------
function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

// --------------------------------------------------------------------------
// Inicialización y eventos
// --------------------------------------------------------------------------
function init() {
  loadSets('en');

  trainerNameInput.value = state.trainerName || '';
  trainerNameInput.addEventListener('input', () => {
    state.trainerName = trainerNameInput.value;
    saveDraft();
    hideError();
  });
  trainerNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      nextStepBtn.click();
    }
  });

  renderStaticChoices();

  const bestPicker = initCardPicker(document.getElementById('bestCardPicker'));
  const wishPicker = initCardPicker(document.getElementById('wishCardPicker'));

  document.getElementById('startBtn').addEventListener('click', () => {
    showScreen('quiz');
    goToStep(1);
  });

  document.getElementById('brandHomeLink').addEventListener('click', (e) => {
    e.preventDefault();
    showScreen('welcome');
  });

  document.getElementById('demoBtn').addEventListener('click', async () => {
    state = structuredClone(DEMO_STATE);
    trainerNameInput.value = state.trainerName;
    renderStaticChoices();
    bestPicker.refresh();
    wishPicker.refresh();
    saveDraft();
    await generateResults(state);
    showToast('Ejemplo listo. Tocá "Editar" para poner tus datos.');
  });

  prevStepBtn.addEventListener('click', () => {
    if (currentStep === 1) {
      showScreen('welcome');
    } else {
      goToStep(currentStep - 1);
    }
  });

  nextStepBtn.addEventListener('click', async () => {
    if (!validateCurrentStep()) return;
    saveDraft();
    if (currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    } else {
      await generateResults(state);
    }
  });

  const VARIANT_ORDER = ['dorada', 'destello', 'analisis'];
  let activeVariant = 'dorada';

  function selectVariant(target) {
    if (!VARIANT_ORDER.includes(target)) return;
    activeVariant = target;
    document.querySelectorAll('.variant-tab').forEach((t) => {
      const active = t.dataset.variant === target;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.poster-card').forEach((card) => {
      card.classList.toggle('is-focused', card.dataset.variantCard === target);
    });
  }

  document.querySelectorAll('.variant-tab').forEach((tab) => {
    tab.addEventListener('click', () => selectVariant(tab.dataset.variant));
  });

  // Deslizar izquierda/derecha en celular para cambiar entre los 3 diseños
  let touchStartX = 0;
  let touchStartY = 0;
  postersGrid.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  postersGrid.addEventListener(
    'touchend',
    (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const idx = VARIANT_ORDER.indexOf(activeVariant);
      const nextIdx = dx < 0 ? (idx + 1) % VARIANT_ORDER.length : (idx - 1 + VARIANT_ORDER.length) % VARIANT_ORDER.length;
      selectVariant(VARIANT_ORDER[nextIdx]);
    },
    { passive: true }
  );

  // Asegurar que Duelo 26/27 arranque seleccionado por defecto
  selectVariant('dorada');

  document.querySelectorAll('[data-download-one]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const variantKey = btn.dataset.downloadOne;
      const out = generatedOutputs?.[variantKey];
      if (!out) return;
      triggerBlobDownload(out.blob, out.filename);
      showToast('Imagen descargada.');
    });
  });

  document.querySelectorAll('[data-share-one]').forEach((btn) => {
    btn.addEventListener('click', () => {
      shareOutputKeys([btn.dataset.shareOne]);
    });
  });

  document.getElementById('downloadZipBtn').addEventListener('click', async () => {
    if (!generatedOutputs) return;
    const btn = document.getElementById('downloadZipBtn');
    btn.disabled = true;
    try {
      const files = VARIANT_ORDER.map((k) => generatedOutputs[k])
        .filter(Boolean)
        .map((o) => ({ name: o.filename, blob: o.blob }));
      const zipBlob = await createZipBlob(files);
      const safeName = generatedOutputs.destello.filename.replace('-clasico.png', '-wrapped-2026.zip');
      triggerBlobDownload(zipBlob, safeName);
      showToast('Descargando carpeta con los 3 diseños...');
    } catch {
      showToast('Probá con "Guardar las 3 imágenes".');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('downloadAllSeparateBtn').addEventListener('click', () => {
    if (!generatedOutputs) return;
    const list = VARIANT_ORDER.map((k) => generatedOutputs[k]).filter(Boolean);
    list.forEach((item, idx) => {
      setTimeout(() => {
        triggerBlobDownload(item.blob, item.filename);
      }, idx * 420);
    });
    showToast('Guardando las 3 imágenes...');
  });

  document.getElementById('shareAllBtn').addEventListener('click', () => {
    shareOutputKeys(VARIANT_ORDER);
  });

  document.getElementById('editAnswersBtn').addEventListener('click', () => {
    showScreen('quiz');
    goToStep(1);
  });

  document.getElementById('restartBtn').addEventListener('click', () => {
    state = defaultState();
    localStorage.removeItem(STORAGE_KEY);
    trainerNameInput.value = '';
    renderStaticChoices();
    bestPicker.refresh();
    wishPicker.refresh();
    revokePreviousOutputs();
    selectVariant('dorada');
    showScreen('quiz');
    goToStep(1);
  });
}

init();
