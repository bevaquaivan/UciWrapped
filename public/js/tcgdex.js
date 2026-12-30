// ==========================================================================
// Cliente TCGdex v2 (100% frontend, CORS habilitado en api.tcgdex.net y assets.tcgdex.net)
// ==========================================================================

const API_BASE = 'https://api.tcgdex.net/v2';

// Caché en memoria por idioma
const setsCache = new Map();
const searchCache = new Map();
const detailCache = new Map();

/**
 * Carga y cachea la lista de expansiones de TCGdex para el idioma indicado.
 * Permite resolver nombre de set y ordenar las expansiones más nuevas primero.
 */
export async function loadSets(lang = 'en') {
  if (setsCache.has(lang)) return setsCache.get(lang);

  const promise = fetch(`${API_BASE}/${lang}/sets`)
    .then((res) => {
      if (!res.ok) throw new Error(`Error sets (${res.status})`);
      return res.json();
    })
    .then((sets) => {
      const byId = new Map();
      // Orden inverso: los índices más altos corresponden a sets más recientes
      sets.forEach((set, idx) => {
        byId.set(set.id, {
          id: set.id,
          name: set.name,
          logo: set.logo || '',
          total: set.cardCount?.official || set.cardCount?.total || '',
          order: idx,
        });
      });
      // Lista de IDs ordenada por longitud descendente para matchear prefijos con guiones (ej. 30th-c)
      const sortedIds = [...byId.keys()].sort((a, b) => b.length - a.length);
      return { byId, sortedIds };
    })
    .catch(() => ({ byId: new Map(), sortedIds: [] }));

  setsCache.set(lang, promise);
  return promise;
}

/**
 * Extrae el setId desde un card.id (ej. "sv03.5-199" -> "sv03.5", "30th-c-015" -> "30th-c").
 */
function resolveSetInfo(cardId, setsMeta) {
  if (!cardId || !setsMeta) return { id: '', name: '', order: -1 };
  for (const sid of setsMeta.sortedIds) {
    if (cardId.startsWith(`${sid}-`)) {
      return setsMeta.byId.get(sid);
    }
  }
  const fallbackId = cardId.split('-')[0];
  return setsMeta.byId.get(fallbackId) || { id: fallbackId, name: fallbackId.toUpperCase(), order: -1 };
}

/**
 * Separa una consulta libre en nombre del Pokémon + número opcional de carta.
 * Ejemplos:
 *  - "Charizard 199" -> { nameQuery: "Charizard", numberQuery: "199" }
 *  - "Umbreon ex 161/131" -> { nameQuery: "Umbreon ex", numberQuery: "161" }
 *  - "Pikachu #238" -> { nameQuery: "Pikachu", numberQuery: "238" }
 */
function parseSearchInput(raw) {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return { nameQuery: '', numberQuery: '' };

  const tokens = cleaned.split(' ');
  const nameTokens = [];
  let numberQuery = '';

  for (const tok of tokens) {
    const cleanTok = tok.replace(/^#/, '');
    const slashMatch = cleanTok.match(/^([A-Za-z]{0,4}\d{1,4})\/\d{1,4}$/);
    if (slashMatch && !numberQuery) {
      numberQuery = slashMatch[1].toUpperCase();
      continue;
    }
    // Número suelto (ej. 199, 025, TG22, GG70, SWSH203) cuando ya hay texto de nombre o más tokens
    if (/^(?:[A-Za-z]{1,4}\d{2,4}|\d{1,4})$/.test(cleanTok) && tokens.length > 1 && !numberQuery) {
      // Evitar confundir "151" si el usuario solo escribió algo corto? Igual es útil como filtro
      numberQuery = cleanTok.toUpperCase();
      continue;
    }
    nameTokens.push(tok);
  }

  return {
    nameQuery: nameTokens.join(' ').trim() || cleaned,
    numberQuery,
  };
}

function normalizeNum(val) {
  return String(val || '')
    .toUpperCase()
    .replace(/^0+/, '') || '0';
}

/**
 * Busca cartas reales en TCGdex v2 y devuelve resultados enriquecidos con URL de miniatura y alta resolución.
 */
export async function searchCards(rawQuery, lang = 'en') {
  const { nameQuery, numberQuery } = parseSearchInput(rawQuery);
  if (!nameQuery || nameQuery.length < 2) return [];

  const cacheKey = `${lang}::${nameQuery.toLowerCase()}::${numberQuery}`;
  if (searchCache.has(cacheKey)) return searchCache.get(cacheKey);

  const setsMeta = await loadSets(lang);

  async function fetchByName(q) {
    const url = `${API_BASE}/${lang}/cards?name=${encodeURIComponent(q)}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }

  let rawCards = await fetchByName(nameQuery);

  // Fallback si la consulta tenía varias palabras (ej. "Charizard ex" o "Lugia V") y devolvió vacío
  if (!rawCards.length && nameQuery.includes(' ')) {
    const parts = nameQuery.split(' ').filter(Boolean);
    const baseList = await fetchByName(parts[0]);
    const rest = parts.slice(1).map((p) => p.toLowerCase());
    rawCards = baseList.filter((c) => {
      const n = (c.name || '').toLowerCase();
      return rest.every((w) => n.includes(w));
    });
  }

  // Quedarse con cartas que tengan imagen oficial en assets.tcgdex.net
  const withImages = rawCards.filter((c) => Boolean(c.image));

  const enriched = withImages.map((c) => {
    const setInfo = resolveSetInfo(c.id, setsMeta);
    const baseImg = c.image.replace(/\/$/, '');
    return {
      id: c.id,
      lang,
      name: c.name,
      localId: c.localId || '',
      setId: setInfo.id,
      setName: setInfo.name || setInfo.id.toUpperCase(),
      setOrder: setInfo.order,
      thumbUrl: `${baseImg}/low.webp`,
      thumbFallbackUrl: `${baseImg}/low.png`,
      highUrl: `${baseImg}/high.png`,
      highWebpUrl: `${baseImg}/high.webp`,
      rarity: '',
      isManual: false,
    };
  });

  // Filtrado y ranking inteligente
  const targetNumNorm = numberQuery ? normalizeNum(numberQuery) : '';
  const exactNameLower = nameQuery.toLowerCase();

  let filtered = enriched;
  if (numberQuery) {
    const exactNumMatches = enriched.filter(
      (c) =>
        normalizeNum(c.localId) === targetNumNorm ||
        String(c.localId).toUpperCase().includes(numberQuery)
    );
    if (exactNumMatches.length) {
      filtered = exactNumMatches;
    }
  }

  filtered.sort((a, b) => {
    // Priorizar coincidencia exacta de número si el usuario lo indicó
    if (numberQuery) {
      const aNum = normalizeNum(a.localId) === targetNumNorm ? 1 : 0;
      const bNum = normalizeNum(b.localId) === targetNumNorm ? 1 : 0;
      if (aNum !== bNum) return bNum - aNum;
    }
    // Priorizar coincidencia exacta de nombre (ej. "Umbreon ex" antes que otras variantes)
    const aExact = a.name.toLowerCase() === exactNameLower ? 1 : 0;
    const bExact = b.name.toLowerCase() === exactNameLower ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    // Priorizar sets más recientes (2026 / 2025 / 2024)
    if (a.setOrder !== b.setOrder) return b.setOrder - a.setOrder;

    // Dentro del mismo set, cartas con número alto (SIR / IR / Secret Rares suelen estar al final)
    const aIdNum = parseInt(a.localId, 10) || 0;
    const bIdNum = parseInt(b.localId, 10) || 0;
    return bIdNum - aIdNum;
  });

  const result = filtered.slice(0, 48);
  searchCache.set(cacheKey, result);
  return result;
}

/**
 * Obtiene detalles completos de una carta específica (rareza, set oficial, contador).
 */
export async function fetchCardDetails(card) {
  if (!card || card.isManual || !card.id) return card;
  const key = `${card.lang || 'en'}::${card.id}`;
  if (detailCache.has(key)) return detailCache.get(key);

  try {
    const res = await fetch(`${API_BASE}/${card.lang || 'en'}/cards/${encodeURIComponent(card.id)}`);
    if (!res.ok) return card;
    const data = await res.json();
    const merged = {
      ...card,
      name: data.name || card.name,
      localId: data.localId || card.localId,
      setName: data.set?.name || card.setName,
      setTotal: data.set?.cardCount?.official || data.set?.cardCount?.total || '',
      rarity: data.rarity || '',
      illustrator: data.illustrator || '',
      types: Array.isArray(data.types) ? data.types : [],
    };
    detailCache.set(key, merged);
    return merged;
  } catch {
    return card;
  }
}

/**
 * Carga una imagen de forma segura para Canvas (evita taint de CORS).
 * - Para rutas locales / mismo origen (ej. assets/logos/*.png) carga directo con Image().
 * - Para URLs externas (TCGdex) usa fetch(..., { mode: 'cors' }) -> Blob -> ObjectURL.
 */
export async function loadCanvasImage(urls) {
  const list = Array.isArray(urls) ? urls.filter(Boolean) : [urls].filter(Boolean);

  for (const url of list) {
    try {
      const isExternal = /^https?:\/\//i.test(url) && !url.startsWith(window.location.origin);

      // Data URLs, Blob URLs o archivos locales del mismo origen
      if (!isExternal || url.startsWith('data:') || url.startsWith('blob:')) {
        const img = await decodeImage(url, false);
        return img;
      }

      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) continue;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      try {
        const img = await decodeImage(objUrl, true);
        return img;
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    } catch {
      // Intentar siguiente URL fallback
    }
  }
  return null;
}

function decodeImage(src, useCors = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

/**
 * Lee un archivo subido localmente por el usuario y lo convierte a Data URL optimizada.
 */
export function readUploadedImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.readAsDataURL(file);
  });
}
