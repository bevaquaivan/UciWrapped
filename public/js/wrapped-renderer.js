// ==========================================================================
// Uciron TCG Wrapped 2026 — Motor de Renderizado Canvas (1080×1920 · 3 Estilos)
// 1. Destello Ucirón  (Paleta 01: #0F0627, #3E44FB -> #C63FF2 -> #FF51FF)
// 2. Edición Dorada   (Paleta Concursos: #F6BE45 -> #FF1DB9)
// 3. Modo Análisis    (Plantilla Análisis: #0047FF -> #3DFF5C, #FDE047)
// ==========================================================================

import { loadCanvasImage } from './tcgdex.js';

export const CANVAS_W = 1080;
export const CANVAS_H = 1920;

const FONT_DISPLAY = '"Albertus Nova", "Marcellus", Georgia, serif';
const FONT_BODY = '"Aristotelica Pro Condensed", "Dosis", sans-serif';

let cachedLogos = null;

async function getOfficialLogos() {
  if (cachedLogos) return cachedLogos;
  const [monoWhite, circleNeg, negLogo] = await Promise.all([
    loadCanvasImage('assets/logos/logo-04-mono-blanco.png'),
    loadCanvasImage('assets/logos/cirulo-logo-02-negativo.png'),
    loadCanvasImage('assets/logos/logo-02-negativo.png'),
  ]);
  cachedLogos = { monoWhite, circleNeg, negLogo };
  return cachedLogos;
}

// --------------------------------------------------------------------------
// Utilidades de dibujo
// --------------------------------------------------------------------------
function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRoundedRect(ctx, x, y, w, h, r, fillStyle) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.restore();
}

function strokeRoundedRect(ctx, x, y, w, h, r, strokeStyle, lineWidth = 2) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

/**
 * Dibuja texto ajustando el tamaño de fuente si supera maxWidth.
 */
function drawFittedText(ctx, text, x, y, {
  fontFamily = FONT_DISPLAY,
  weight = 400,
  maxSize = 64,
  minSize = 26,
  maxWidth = 900,
  color = '#FAFAFF',
  align = 'center',
  uppercase = false,
  shadow = false,
} = {}) {
  const content = uppercase ? String(text || '').toUpperCase() : String(text || '');
  let size = maxSize;
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';

  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(content).width <= maxWidth) break;
    size -= 2;
  }

  if (shadow) {
    ctx.shadowColor = 'rgba(6, 2, 18, 0.65)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
  }
  ctx.fillStyle = color;
  ctx.fillText(content, x, y, maxWidth);
  ctx.restore();
  return size;
}

/**
 * Envuelve texto en múltiples líneas (máximo maxLines) y devuelve la altura total usada.
 */
function drawWrappedText(ctx, text, x, y, {
  fontFamily = FONT_BODY,
  weight = 700,
  size = 28,
  lineHeight = 36,
  maxWidth = 420,
  maxLines = 2,
  color = '#FAFAFF',
  align = 'left',
} = {}) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 0;

  ctx.save();
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';

  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Juntar el resto en la última línea y truncar con elipsis si sobra
        const remainder = words.slice(i).join(' ');
        let last = remainder;
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 3) {
          last = last.slice(0, -1);
        }
        current = last === remainder ? last : `${last.trim()}…`;
        break;
      }
    }
  }
  lines.push(current);

  lines.slice(0, maxLines).forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
  ctx.restore();
  return lines.length * lineHeight;
}

/**
 * Dibuja una carta Pokémon oficial dentro de un rectángulo redondeado con sombra suave y brillo sutil.
 * Si no hay imagen (carta manual sin foto), dibuja una lámina coleccionista estilizada con el logo circular.
 */
function drawPokemonCard(ctx, img, cardMeta, x, y, w, h, {
  radius = 22,
  borderGradient = null,
  shadowColor = 'rgba(0, 0, 0, 0.58)',
  fallbackLogo = null,
  accentColor = '#C63FF2',
} = {}) {
  ctx.save();

  // Sombra de elevación
  ctx.save();
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = '#0D091D';
  ctx.fill();
  ctx.restore();

  // Recorte y dibujo de carta
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (img) {
    // Cover limpio respetando proporción de carta TCG (63x88)
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = x;
    let dy = y;
    if (imgRatio > boxRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = x - (dw - w) / 2;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = y - (dh - h) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);

    // Brillo diagonal holográfico muy sutil (no tapa el arte)
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
  } else {
    // Fallback elegante cuando el usuario cargó solo texto sin foto
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#1D1247');
    bg.addColorStop(0.55, '#120A2A');
    bg.addColorStop(1, '#26103C');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    if (fallbackLogo) {
      const logoSize = Math.min(w, h) * 0.44;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(fallbackLogo, x + (w - logoSize) / 2, y + h * 0.2, logoSize, logoSize);
      ctx.restore();
    }

    drawWrappedText(ctx, (cardMeta?.name || 'CARTA SECRETA').toUpperCase(), x + w / 2, y + h * 0.72, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      size: Math.round(w * 0.085),
      lineHeight: Math.round(w * 0.11),
      maxWidth: w - 36,
      maxLines: 2,
      color: '#FAFAFF',
      align: 'center',
    });

    if (cardMeta?.setName) {
      drawFittedText(ctx, cardMeta.setName, x + w / 2, y + h * 0.88, {
        fontFamily: FONT_BODY,
        weight: 600,
        maxSize: Math.round(w * 0.062),
        minSize: 16,
        maxWidth: w - 36,
        color: accentColor,
        align: 'center',
      });
    }
  }
  ctx.restore();

  // Borde nítido exterior
  strokeRoundedRect(
    ctx,
    x,
    y,
    w,
    h,
    radius,
    borderGradient || 'rgba(255, 255, 255, 0.28)',
    2.5
  );

  ctx.restore();
}

/**
 * Dibuja el logo oficial Uciron mono-blanco SIN SOMBRA (regla de marca uciron-memoria).
 */
function drawCleanLogo(ctx, img, centerX, topY, targetHeight) {
  if (!img) return;
  const ratio = img.width / img.height;
  const drawH = targetHeight;
  const drawW = drawH * ratio;
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.drawImage(img, centerX - drawW / 2, topY, drawW, drawH);
  ctx.restore();
}

/**
 * Dibuja fondo atmosférico difuminado con el arte de la carta + bokeh suave (regla uciron-memoria).
 */
function drawBlurredCardBackdrop(ctx, cardImg, opacity = 0.2) {
  if (!cardImg) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  if ('filter' in ctx) {
    ctx.filter = 'blur(46px) saturate(1.25)';
  }
  // Escalar cubriendo todo el lienzo 1080x1920
  const scale = Math.max(CANVAS_W / cardImg.width, CANVAS_H / cardImg.height) * 1.12;
  const dw = cardImg.width * scale;
  const dh = cardImg.height * scale;
  ctx.drawImage(cardImg, (CANVAS_W - dw) / 2, (CANVAS_H - dh) / 2, dw, dh);
  ctx.restore();
}

function drawBokehOrbs(ctx, orbs) {
  ctx.save();
  for (const [cx, cy, r, color, alpha] of orbs) {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function formatCardSubtitle(card) {
  if (!card) return '';
  const parts = [];
  if (card.setName) parts.push(card.setName);
  if (card.localId) {
    parts.push(card.setTotal ? `#${card.localId}/${card.setTotal}` : `#${card.localId}`);
  }
  return parts.join(' · ');
}

// ==========================================================================
// DISEÑO 1: DESTELLO UCIRÓN (Paleta 01 Oficial · Carta Protagonista)
// ==========================================================================
function renderDestello(ctx, data, assets) {
  // Base oscura Paleta 01
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0, '#130833');
  bgGrad.addColorStop(0.5, '#0F0627');
  bgGrad.addColorStop(1, '#0B0A13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Arte de la carta difuminado muy sutil
  drawBlurredCardBackdrop(ctx, assets.bestCardImg, 0.22);

  // Velo oscuro para garantizar contraste alto
  const veil = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  veil.addColorStop(0, 'rgba(15, 6, 39, 0.72)');
  veil.addColorStop(0.45, 'rgba(15, 6, 39, 0.56)');
  veil.addColorStop(1, 'rgba(11, 10, 19, 0.88)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Resplandores oficiales #3E44FB y #C63FF2 + bokeh suave
  drawBokehOrbs(ctx, [
    [180, 260, 440, '#3E44FB', 0.42],
    [920, 740, 460, '#C63FF2', 0.34],
    [540, 720, 390, '#FF51FF', 0.22],
    [190, 1560, 380, '#3E44FB', 0.26],
    [890, 1740, 340, '#C63FF2', 0.24],
    [220, 520, 24, '#E098FF', 0.26],
    [870, 460, 18, '#F4DEFF', 0.22],
    [820, 1020, 28, '#3E44FB', 0.3],
    [160, 980, 16, '#FF51FF', 0.28],
  ]);

  // Logo oficial mono-blanco SIN SOMBRA
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 74, 78);

  // Pill superior WRAPPED 2026
  const pillW = 390;
  const pillH = 48;
  const pillX = (CANVAS_W - pillW) / 2;
  const pillY = 174;
  const brandGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
  brandGrad.addColorStop(0, '#3E44FB');
  brandGrad.addColorStop(0.55, '#C63FF2');
  brandGrad.addColorStop(1, '#FF51FF');
  fillRoundedRect(ctx, pillX, pillY, pillW, pillH, 999, 'rgba(20, 12, 50, 0.78)');
  strokeRoundedRect(ctx, pillX, pillY, pillW, pillH, 999, brandGrad, 2.4);
  drawFittedText(ctx, 'UCIRÓN WRAPPED · 2026', CANVAS_W / 2, pillY + 32, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    color: '#F4DEFF',
  });

  // Nombre del entrenador y arquetipo
  drawFittedText(ctx, data.trainerName, CANVAS_W / 2, 294, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 68,
    minSize: 38,
    maxWidth: 920,
    color: '#FAFAFF',
    uppercase: true,
    shadow: true,
  });

  drawFittedText(ctx, `${data.archetype.title}  ·  ${data.tenureShort}`, CANVAS_W / 2, 344, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 28,
    minSize: 20,
    maxWidth: 920,
    color: '#E098FF',
  });

  // Etiqueta carta protagonista
  drawFittedText(ctx, 'MI MEJOR CARTA DEL 2026', CANVAS_W / 2, 404, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    color: '#F6BE45',
  });

  // Carta protagonista centrada (430 × 600)
  const cardW = 430;
  const cardH = 600;
  const cardX = (CANVAS_W - cardW) / 2;
  const cardY = 426;
  const cardBorder = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardBorder.addColorStop(0, '#E098FF');
  cardBorder.addColorStop(0.5, '#3E44FB');
  cardBorder.addColorStop(1, '#FF51FF');

  drawPokemonCard(ctx, assets.bestCardImg, data.bestCard, cardX, cardY, cardW, cardH, {
    radius: 24,
    borderGradient: cardBorder,
    shadowColor: 'rgba(8, 3, 28, 0.78)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#E098FF',
  });

  // Nombre y detalles de la mejor carta
  drawFittedText(ctx, data.bestCard?.name || 'Mi carta del año', CANVAS_W / 2, 1084, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 44,
    minSize: 26,
    maxWidth: 920,
    color: '#FAFAFF',
    uppercase: true,
    shadow: true,
  });

  const bestMetaLine = [formatCardSubtitle(data.bestCard), data.howGotLabel].filter(Boolean).join(' · ');
  drawFittedText(ctx, bestMetaLine || 'Temporada 2026', CANVAS_W / 2, 1126, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 26,
    minSize: 18,
    maxWidth: 920,
    color: '#D8D3F0',
  });

  // 3 tarjetas de stats clave
  const statY = 1166;
  const statH = 162;
  const gap = 20;
  const statW = (928 - gap * 2) / 3;
  const startX = 76;

  const stats = [
    { label: 'SOBRES ABIERTOS', value: data.packsLabel, sub: data.packsSub, accent: '#E098FF' },
    { label: 'EN LA COMUNIDAD', value: data.joinMonthShort, sub: data.tenureDetail, accent: '#F6BE45' },
    { label: 'SET FAVORITO', value: data.favSet, sub: data.profileLabel, accent: '#3DFF5C' },
  ];

  stats.forEach((st, i) => {
    const sx = startX + i * (statW + gap);
    fillRoundedRect(ctx, sx, statY, statW, statH, 20, 'rgba(20, 13, 48, 0.84)');
    strokeRoundedRect(ctx, sx, statY, statW, statH, 20, 'rgba(224, 152, 255, 0.28)', 1.8);

    drawFittedText(ctx, st.label, sx + statW / 2, statY + 38, {
      fontFamily: FONT_BODY,
      weight: 700,
      maxSize: 22,
      minSize: 17,
      maxWidth: statW - 22,
      color: st.accent,
    });

    // Mantener siempre Marcellus en MAYÚSCULAS para coherencia de marca
    const valStr = String(st.value || '').toUpperCase();
    if (valStr.length > 13) {
      drawWrappedText(ctx, valStr, sx + statW / 2, statY + 78, {
        fontFamily: FONT_DISPLAY,
        weight: 400,
        size: 25,
        lineHeight: 30,
        maxWidth: statW - 24,
        maxLines: 2,
        color: '#FAFAFF',
        align: 'center',
      });
    } else {
      drawFittedText(ctx, valStr, sx + statW / 2, statY + 96, {
        fontFamily: FONT_DISPLAY,
        weight: 400,
        maxSize: 34,
        minSize: 22,
        maxWidth: statW - 24,
        color: '#FAFAFF',
        uppercase: true,
      });
    }

    drawFittedText(ctx, st.sub, sx + statW / 2, statY + 142, {
      fontFamily: FONT_BODY,
      weight: 600,
      maxSize: 21,
      minSize: 16,
      maxWidth: statW - 22,
      color: '#C7C0E6',
    });
  });

  // Panel horizontal Objetivo 2027
  const wishY = 1358;
  const wishH = 248;
  fillRoundedRect(ctx, 76, wishY, 928, wishH, 24, 'rgba(18, 11, 44, 0.88)');
  const wishBorder = ctx.createLinearGradient(76, wishY, 1004, wishY + wishH);
  wishBorder.addColorStop(0, 'rgba(62, 68, 251, 0.72)');
  wishBorder.addColorStop(1, 'rgba(255, 81, 255, 0.72)');
  strokeRoundedRect(ctx, 76, wishY, 928, wishH, 24, wishBorder, 2);

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 104, wishY + 22, 146, 204, {
    radius: 13,
    borderGradient: 'rgba(246, 190, 69, 0.75)',
    shadowColor: 'rgba(0, 0, 0, 0.5)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#F6BE45',
  });

  drawFittedText(ctx, 'OBJETIVO PARA EL 2027', 284, wishY + 62, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 24,
    maxWidth: 680,
    color: '#F6BE45',
    align: 'left',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Carta soñada 2027', 284, wishY + 116, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 42,
    minSize: 25,
    maxWidth: 680,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'En la mira para el próximo año', 284, wishY + 158, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 26,
    minSize: 18,
    maxWidth: 680,
    color: '#D8D3F0',
    align: 'left',
  });

  drawFittedText(ctx, `Perfil: ${data.profileLabel} · ${data.archetype.tagline}`, 284, wishY + 206, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 23,
    minSize: 17,
    maxWidth: 680,
    color: '#E098FF',
    align: 'left',
  });

  // Mejor momento comunitario
  drawFittedText(ctx, 'MI MEJOR MOMENTO DEL AÑO', CANVAS_W / 2, 1666, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 23,
    color: '#B9B2DF',
  });

  drawFittedText(ctx, `“${data.momentLabel}”`, CANVAS_W / 2, 1714, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 31,
    minSize: 22,
    maxWidth: 920,
    color: '#FAFAFF',
  });

  // Línea firma y pie
  const lineGrad = ctx.createLinearGradient(180, 1764, 900, 1764);
  lineGrad.addColorStop(0, 'rgba(62, 68, 251, 0)');
  lineGrad.addColorStop(0.25, '#3E44FB');
  lineGrad.addColorStop(0.75, '#C63FF2');
  lineGrad.addColorStop(1, 'rgba(255, 81, 255, 0)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(180, 1762, 720, 3);

  drawFittedText(ctx, 'COMUNIDAD WHATSAPP UCIRÓN TCG  ·  WWW.UCIRONTCG.AR', CANVAS_W / 2, 1818, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    color: '#D5CEF0',
  });
}

// ==========================================================================
// DISEÑO 2: EDICIÓN DORADA (Paleta Concursos #F6BE45 -> #FF1DB9 · Duelo 2026 vs 2027)
// ==========================================================================
function renderDorada(ctx, data, assets) {
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bgGrad.addColorStop(0, '#1D0A2B');
  bgGrad.addColorStop(0.5, '#11071C');
  bgGrad.addColorStop(1, '#1B0E18');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBlurredCardBackdrop(ctx, assets.bestCardImg, 0.16);

  const veil = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  veil.addColorStop(0, 'rgba(22, 8, 34, 0.78)');
  veil.addColorStop(0.5, 'rgba(17, 7, 28, 0.66)');
  veil.addColorStop(1, 'rgba(15, 7, 20, 0.9)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Auras dorado + magenta oficiales de Paleta Concursos
  drawBokehOrbs(ctx, [
    [900, 220, 440, '#F6BE45', 0.34],
    [160, 760, 440, '#FF1DB9', 0.3],
    [880, 1280, 400, '#F6BE45', 0.2],
    [220, 1740, 380, '#FF1DB9', 0.25],
    [540, 460, 22, '#F6BE45', 0.3],
    [130, 1100, 18, '#FF1DB9', 0.28],
  ]);

  // Marco editorial dorado sutil
  const frameGrad = ctx.createLinearGradient(44, 44, 1036, 1876);
  frameGrad.addColorStop(0, 'rgba(246, 190, 69, 0.68)');
  frameGrad.addColorStop(0.5, 'rgba(255, 29, 185, 0.45)');
  frameGrad.addColorStop(1, 'rgba(246, 190, 69, 0.68)');
  strokeRoundedRect(ctx, 44, 44, CANVAS_W - 88, CANVAS_H - 88, 30, frameGrad, 2.2);

  // Encabezado asimétrico + sello circular oficial Uciron
  drawFittedText(ctx, 'EDICIÓN COLECCIONISTA  ·  WRAPPED 2026', 88, 122, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    maxWidth: 700,
    color: '#F6BE45',
    align: 'left',
  });

  drawFittedText(ctx, data.trainerName, 88, 206, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 68,
    minSize: 38,
    maxWidth: 700,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
    shadow: true,
  });

  // Medalla de arquetipo dorada-magenta
  const badgeW = 490;
  const badgeH = 54;
  const badgeGrad = ctx.createLinearGradient(88, 234, 88 + badgeW, 288);
  badgeGrad.addColorStop(0, '#F6BE45');
  badgeGrad.addColorStop(1, '#FF1DB9');
  fillRoundedRect(ctx, 88, 234, badgeW, badgeH, 999, badgeGrad);
  drawFittedText(ctx, data.archetype.title, 88 + badgeW / 2, 270, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 26,
    minSize: 18,
    maxWidth: badgeW - 36,
    color: '#11071C',
    uppercase: true,
  });

  // Sello circular oficial (sin sombra pesada, limpio)
  if (assets.logos.circleNeg) {
    ctx.save();
    ctx.drawImage(assets.logos.circleNeg, 832, 92, 166, 166);
    ctx.restore();
  }

  // Subtítulo del duelo de cartas
  drawFittedText(ctx, 'LO QUE LOGRÉ EN 2026  VS  MI OBJETIVO 2027', CANVAS_W / 2, 356, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 26,
    color: '#F5D8FF',
  });

  // Dos vidrieras lado a lado (x=82 y x=558, ancho 440 cada una)
  const panelY = 386;
  const panelW = 440;
  const panelH = 716;

  // --- Izquierda: HIT 2026 ---
  fillRoundedRect(ctx, 82, panelY, panelW, panelH, 26, 'rgba(30, 14, 42, 0.84)');
  strokeRoundedRect(ctx, 82, panelY, panelW, panelH, 26, 'rgba(246, 190, 69, 0.65)', 2.2);

  fillRoundedRect(ctx, 112, panelY + 20, 198, 42, 999, '#F6BE45');
  drawFittedText(ctx, 'HIT DEL 2026', 112 + 99, panelY + 49, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 23,
    color: '#12071E',
  });

  drawPokemonCard(ctx, assets.bestCardImg, data.bestCard, 118, panelY + 78, 368, 514, {
    radius: 20,
    borderGradient: 'rgba(246, 190, 69, 0.82)',
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#F6BE45',
  });

  drawFittedText(ctx, data.bestCard?.name || 'Mejor carta 2026', 82 + panelW / 2, panelY + 638, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 32,
    minSize: 20,
    maxWidth: panelW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.bestCard) || data.howGotLabel, 82 + panelW / 2, panelY + 678, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 23,
    minSize: 16,
    maxWidth: panelW - 36,
    color: '#F6BE45',
  });

  // --- Derecha: META 2027 ---
  fillRoundedRect(ctx, 558, panelY, panelW, panelH, 26, 'rgba(30, 14, 42, 0.84)');
  strokeRoundedRect(ctx, 558, panelY, panelW, panelH, 26, 'rgba(255, 29, 185, 0.65)', 2.2);

  fillRoundedRect(ctx, 588, panelY + 20, 198, 42, 999, '#FF1DB9');
  drawFittedText(ctx, 'META 2027', 588 + 99, panelY + 49, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 23,
    color: '#FAFAFF',
  });

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 594, panelY + 78, 368, 514, {
    radius: 20,
    borderGradient: 'rgba(255, 29, 185, 0.8)',
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#FF51FF',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Objetivo 2027', 558 + panelW / 2, panelY + 638, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 32,
    minSize: 20,
    maxWidth: panelW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'Próximo objetivo', 558 + panelW / 2, panelY + 678, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 23,
    minSize: 16,
    maxWidth: panelW - 36,
    color: '#FF9EE5',
  });

  // Pasaporte del coleccionista (2×2 bloques)
  const gridY = 1138;
  const cellW = 446;
  const cellH = 148;
  const cellGap = 24;

  const passport = [
    { x: 82, y: gridY, label: 'SOBRES ABIERTOS EN 2026', val: data.packsLabel, sub: data.packsSub, accent: '#F6BE45' },
    { x: 82 + cellW + cellGap, y: gridY, label: 'EN LA COMUNIDAD DESDE', val: data.joinMonthLabel, sub: data.tenureDetail, accent: '#FF6BD6' },
    { x: 82, y: gridY + cellH + 20, label: 'PERFIL DE ENTRENADOR', val: data.profileLabel, sub: data.howGotLabel, accent: '#FF6BD6' },
    { x: 82 + cellW + cellGap, y: gridY + cellH + 20, label: 'EXPANSIÓN FAVORITA', val: data.favSet, sub: 'Temporada 2026', accent: '#F6BE45' },
  ];

  passport.forEach((box) => {
    fillRoundedRect(ctx, box.x, box.y, cellW, cellH, 20, 'rgba(26, 12, 38, 0.86)');
    strokeRoundedRect(ctx, box.x, box.y, cellW, cellH, 20, 'rgba(246, 190, 69, 0.28)', 1.6);

    drawFittedText(ctx, box.label, box.x + 26, box.y + 40, {
      fontFamily: FONT_BODY,
      weight: 700,
      maxSize: 22,
      minSize: 17,
      maxWidth: cellW - 52,
      color: box.accent,
      align: 'left',
    });

    drawFittedText(ctx, box.val, box.x + 26, box.y + 92, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 36,
      minSize: 22,
      maxWidth: cellW - 52,
      color: '#FAFAFF',
      align: 'left',
      uppercase: true,
    });

    drawFittedText(ctx, box.sub, box.x + 26, box.y + 130, {
      fontFamily: FONT_BODY,
      weight: 600,
      maxSize: 22,
      maxWidth: cellW - 52,
      color: '#D7CBE6',
      align: 'left',
    });
  });

  // Bloque ancho de momento inolvidable
  const momY = 1482;
  fillRoundedRect(ctx, 82, momY, 916, 122, 22, 'rgba(246, 190, 69, 0.12)');
  strokeRoundedRect(ctx, 82, momY, 916, 122, 22, 'rgba(246, 190, 69, 0.45)', 1.8);

  drawFittedText(ctx, 'MOMENTO FAVORITO EN LA COMUNIDAD', CANVAS_W / 2, momY + 44, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 22,
    color: '#F6BE45',
  });

  drawFittedText(ctx, data.momentLabel, CANVAS_W / 2, momY + 94, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 32,
    minSize: 22,
    maxWidth: 860,
    color: '#FAFAFF',
  });

  // Pie de marca con logo oficial mono-blanco SIN SOMBRA
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 1656, 72);
  drawFittedText(ctx, 'WWW.UCIRONTCG.AR  ·  COMUNIDAD POKÉMON TCG', CANVAS_W / 2, 1796, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    color: '#E7D5EF',
  });
}

// ==========================================================================
// DISEÑO 3: MODO ANÁLISIS (Plantilla Oficial Análisis #0047FF -> #3DFF5C)
// ==========================================================================
function renderAnalisis(ctx, data, assets) {
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bgGrad.addColorStop(0, '#091124');
  bgGrad.addColorStop(0.5, '#0B0F1A');
  bgGrad.addColorStop(1, '#071412');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBlurredCardBackdrop(ctx, assets.bestCardImg, 0.14);

  const veil = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  veil.addColorStop(0, 'rgba(9, 17, 36, 0.8)');
  veil.addColorStop(0.5, 'rgba(11, 15, 26, 0.72)');
  veil.addColorStop(1, 'rgba(7, 20, 18, 0.92)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Auras #0047FF y #3DFF5C
  drawBokehOrbs(ctx, [
    [160, 240, 440, '#0047FF', 0.36],
    [920, 1460, 480, '#3DFF5C', 0.24],
    [880, 320, 320, '#0047FF', 0.2],
    [200, 1260, 360, '#0047FF', 0.2],
  ]);

  // Barra superior firma Plantilla Análisis (-135deg #0047FF -> #3DFF5C)
  const topBarGrad = ctx.createLinearGradient(76, 84, 1004, 84);
  topBarGrad.addColorStop(0, '#0047FF');
  topBarGrad.addColorStop(1, '#3DFF5C');
  fillRoundedRect(ctx, 76, 82, 928, 12, 4, topBarGrad);

  // Encabezado técnico pro
  drawFittedText(ctx, 'ANÁLISIS ANUAL DE ENTRENADOR  ·  2026', 76, 144, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    maxWidth: 660,
    color: '#3DFF5C',
    align: 'left',
  });

  drawFittedText(ctx, data.trainerName, 76, 224, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 66,
    minSize: 36,
    maxWidth: 650,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
    shadow: true,
  });

  drawFittedText(ctx, `RANGO: ${data.archetype.title}`, 76, 274, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 29,
    minSize: 20,
    maxWidth: 650,
    color: '#FDE047',
    align: 'left',
    uppercase: true,
  });

  // Logo oficial mono-blanco en esquina superior derecha SIN SOMBRA
  if (assets.logos.monoWhite) {
    const logoH = 82;
    const logoW = logoH * (assets.logos.monoWhite.width / assets.logos.monoWhite.height);
    ctx.save();
    ctx.drawImage(assets.logos.monoWhite, 1004 - logoW, 134, logoW, logoH);
    ctx.restore();
  }

  // División Pro: Izquierda (Carta MVP 2026) + Derecha (4 métricas rectangulares nítidas)
  const splitY = 318;
  const leftW = 474;
  const splitH = 720;

  const boxGrad = ctx.createLinearGradient(76, splitY, 1004, splitY + splitH);
  boxGrad.addColorStop(0, '#0047FF');
  boxGrad.addColorStop(1, '#3DFF5C');

  fillRoundedRect(ctx, 76, splitY, leftW, splitH, 18, 'rgba(10, 16, 30, 0.88)');
  strokeRoundedRect(ctx, 76, splitY, leftW, splitH, 18, boxGrad, 2.2);

  fillRoundedRect(ctx, 102, splitY + 20, 212, 40, 8, 'rgba(61, 255, 92, 0.16)');
  strokeRoundedRect(ctx, 102, splitY + 20, 212, 40, 8, '#3DFF5C', 1.5);
  drawFittedText(ctx, 'MVP DEL 2026', 208, splitY + 48, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 23,
    color: '#3DFF5C',
  });

  drawPokemonCard(ctx, assets.bestCardImg, data.bestCard, 117, splitY + 76, 392, 548, {
    radius: 18,
    borderGradient: topBarGrad,
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#3DFF5C',
  });

  drawFittedText(ctx, data.bestCard?.name || 'Carta MVP', 76 + leftW / 2, splitY + 664, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 32,
    minSize: 20,
    maxWidth: leftW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.bestCard) || data.howGotLabel, 76 + leftW / 2, splitY + 700, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 22,
    minSize: 16,
    maxWidth: leftW - 36,
    color: '#B1C8E6',
  });

  // Columna derecha: 4 cajas rectangulares de estadísticas estilo Análisis
  const rightX = 576;
  const rightW = 428;
  const metricGap = 18;
  const metricH = (splitH - metricGap * 3) / 4;

  const metrics = [
    { label: 'SOBRES ABIERTOS', value: data.packsLabel, sub: data.packsSub, color: '#3DFF5C' },
    { label: 'MIEMBRO COMUNIDAD', value: data.joinMonthLabel, sub: data.tenureDetail, color: '#FDE047' },
    { label: 'PERFIL TCG', value: data.profileLabel, sub: `MVP: ${data.howGotLabel}`, color: '#FAFAFF' },
    { label: 'EXPANSIÓN TOP', value: data.favSet, sub: 'Preferida de 2026', color: '#FAFAFF' },
  ];

  metrics.forEach((m, idx) => {
    const my = splitY + idx * (metricH + metricGap);
    const mGrad = ctx.createLinearGradient(rightX, my, rightX + rightW, my + metricH);
    mGrad.addColorStop(0, '#0047FF');
    mGrad.addColorStop(1, '#3DFF5C');

    fillRoundedRect(ctx, rightX, my, rightW, metricH, 16, 'rgba(10, 16, 30, 0.88)');
    strokeRoundedRect(ctx, rightX, my, rightW, metricH, 16, mGrad, 2);

    drawFittedText(ctx, m.label, rightX + 24, my + 40, {
      fontFamily: FONT_BODY,
      weight: 700,
      maxSize: 22,
      minSize: 17,
      maxWidth: rightW - 48,
      color: '#A5C1E4',
      align: 'left',
    });

    drawFittedText(ctx, m.value, rightX + 24, my + 98, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 38,
      minSize: 22,
      maxWidth: rightW - 48,
      color: m.color,
      align: 'left',
      uppercase: true,
    });

    drawFittedText(ctx, m.sub, rightX + 24, my + 138, {
      fontFamily: FONT_BODY,
      weight: 600,
      maxSize: 23,
      minSize: 16,
      maxWidth: rightW - 48,
      color: '#D2E0F5',
      align: 'left',
    });
  });

  // Panel horizontal Radar Objetivo 2027
  const targetY = 1072;
  const targetH = 352;
  fillRoundedRect(ctx, 76, targetY, 928, targetH, 18, 'rgba(10, 16, 30, 0.9)');
  strokeRoundedRect(ctx, 76, targetY, 928, targetH, 18, topBarGrad, 2.2);

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 108, targetY + 30, 208, 292, {
    radius: 15,
    borderGradient: '#3DFF5C',
    shadowColor: 'rgba(0, 0, 0, 0.58)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#3DFF5C',
  });

  fillRoundedRect(ctx, 350, targetY + 34, 292, 42, 8, 'rgba(0, 71, 255, 0.28)');
  strokeRoundedRect(ctx, 350, targetY + 34, 292, 42, 8, '#3DFF5C', 1.5);
  drawFittedText(ctx, 'OBJETIVO EN LA MIRA · 2027', 350 + 146, targetY + 63, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 21,
    color: '#3DFF5C',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Objetivo 2027', 350, targetY + 136, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 44,
    minSize: 26,
    maxWidth: 620,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'Próxima búsqueda de temporada', 350, targetY + 180, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 26,
    minSize: 18,
    maxWidth: 620,
    color: '#B1C8E6',
    align: 'left',
  });

  // Barra de progreso hacia la meta 2027
  drawFittedText(ctx, 'SUERTE CARGADA PARA 2027', 350, targetY + 236, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 22,
    maxWidth: 420,
    color: '#FDE047',
    align: 'left',
  });
  drawFittedText(ctx, '100% HYPE', 964, targetY + 236, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 22,
    color: '#3DFF5C',
    align: 'right',
  });

  fillRoundedRect(ctx, 350, targetY + 252, 614, 22, 999, 'rgba(255, 255, 255, 0.09)');
  fillRoundedRect(ctx, 350, targetY + 252, 540, 22, 999, topBarGrad);

  drawFittedText(ctx, data.archetype.tagline, 350, targetY + 314, {
    fontFamily: FONT_BODY,
    weight: 600,
    maxSize: 24,
    minSize: 17,
    maxWidth: 620,
    color: '#D2E0F5',
    align: 'left',
  });

  // Caja de momento destacado
  const footBoxY = 1458;
  fillRoundedRect(ctx, 76, footBoxY, 928, 152, 18, 'rgba(10, 16, 30, 0.88)');
  strokeRoundedRect(ctx, 76, footBoxY, 928, 152, 18, 'rgba(61, 255, 92, 0.35)', 1.8);

  drawFittedText(ctx, 'HIGHLIGHT DE LA COMUNIDAD 2026', 110, footBoxY + 48, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 23,
    color: '#3DFF5C',
    align: 'left',
  });

  drawFittedText(ctx, data.momentLabel, 110, footBoxY + 106, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 34,
    minSize: 22,
    maxWidth: 860,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  // Pie de marca con barra firma Análisis
  fillRoundedRect(ctx, 76, 1648, 928, 10, 4, topBarGrad);
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 1684, 70);
  drawFittedText(ctx, 'COMUNIDAD WHATSAPP UCIRÓN TCG  ·  WWW.UCIRONTCG.AR', CANVAS_W / 2, 1814, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 25,
    color: '#B1C8E6',
  });
}

// ==========================================================================
// API principal: genera las 3 imágenes 1080×1920 como PNG Blobs + DataURLs
// ==========================================================================
export async function renderAllWrappedDesigns(data) {
  // Asegurar que las fuentes Google Fonts estén cargadas antes de dibujar en Canvas
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.all([
        document.fonts.load('400 48px "Marcellus"'),
        document.fonts.load('700 28px "Dosis"'),
        document.fonts.ready,
      ]);
    } catch {
      // Continuar incluso si el navegador no soporta font.load parcial
    }
  }

  const bestUrls = data.bestCard
    ? [data.bestCard.customDataUrl, data.bestCard.highUrl, data.bestCard.highWebpUrl, data.bestCard.thumbFallbackUrl, data.bestCard.thumbUrl]
    : [];
  const wishUrls = data.wishCard
    ? [data.wishCard.customDataUrl, data.wishCard.highUrl, data.wishCard.highWebpUrl, data.wishCard.thumbFallbackUrl, data.wishCard.thumbUrl]
    : [];

  const [logos, bestCardImg, wishCardImg] = await Promise.all([
    getOfficialLogos(),
    loadCanvasImage(bestUrls),
    loadCanvasImage(wishUrls),
  ]);

  const assets = { logos, bestCardImg, wishCardImg };

  const variants = [
    { key: 'destello', suffix: 'destello-uciron', draw: renderDestello },
    { key: 'dorada', suffix: 'edicion-dorada', draw: renderDorada },
    { key: 'analisis', suffix: 'modo-analisis', draw: renderAnalisis },
  ];

  const outputs = {};

  for (const variant of variants) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    variant.draw(ctx, data, assets);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1));
    const url = URL.createObjectURL(blob);
    outputs[variant.key] = {
      key: variant.key,
      filename: `uciron-wrapped-2026-${slugify(data.trainerName)}-${variant.suffix}.png`,
      blob,
      url,
    };
  }

  return outputs;
}

function slugify(str) {
  return (
    String(str || 'entrenador')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 22) || 'entrenador'
  );
}
