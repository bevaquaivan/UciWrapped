// ==========================================================================
// Uciron TCG Wrapped 2026 — Motor de Renderizado Canvas (1080×1920 · 3 Estilos)
// Tipografía grande, amena y legible en pantallas de celular / WhatsApp.
// 1. Clásico      (Paleta 01: #0F0627, #3E44FB -> #C63FF2 -> #FF51FF)
// 2. Duelo 26/27  (Paleta Concursos: #F6BE45 -> #FF1DB9)
// 3. Ficha Pro    (Paleta Análisis: #0047FF -> #3DFF5C, #FDE047)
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

function drawWrappedText(ctx, text, x, y, {
  fontFamily = FONT_BODY,
  weight = 700,
  size = 32,
  lineHeight = 40,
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

function drawPokemonCard(ctx, img, cardMeta, x, y, w, h, {
  radius = 22,
  borderGradient = null,
  shadowColor = 'rgba(0, 0, 0, 0.58)',
  fallbackLogo = null,
  accentColor = '#C63FF2',
} = {}) {
  ctx.save();

  ctx.save();
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = '#0D091D';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (img) {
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

    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    sheen.addColorStop(0.3, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.07)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
  } else {
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#1D1247');
    bg.addColorStop(0.55, '#120A2A');
    bg.addColorStop(1, '#26103C');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    if (fallbackLogo) {
      const logoSize = Math.min(w, h) * 0.42;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(fallbackLogo, x + (w - logoSize) / 2, y + h * 0.18, logoSize, logoSize);
      ctx.restore();
    }

    drawWrappedText(ctx, (cardMeta?.name || 'CARTA SECRETA').toUpperCase(), x + w / 2, y + h * 0.72, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      size: Math.round(w * 0.095),
      lineHeight: Math.round(w * 0.115),
      maxWidth: w - 34,
      maxLines: 2,
      color: '#FAFAFF',
      align: 'center',
    });

    if (cardMeta?.setName) {
      drawFittedText(ctx, cardMeta.setName, x + w / 2, y + h * 0.89, {
        fontFamily: FONT_BODY,
        weight: 700,
        maxSize: Math.round(w * 0.07),
        minSize: 20,
        maxWidth: w - 34,
        color: accentColor,
        align: 'center',
      });
    }
  }
  ctx.restore();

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

function drawBlurredCardBackdrop(ctx, cardImg, opacity = 0.2) {
  if (!cardImg) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  if ('filter' in ctx) {
    ctx.filter = 'blur(46px) saturate(1.25)';
  }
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
// DISEÑO 1: CLÁSICO (Paleta 01 Oficial · Carta Protagonista)
// ==========================================================================
function renderDestello(ctx, data, assets) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0, '#130833');
  bgGrad.addColorStop(0.5, '#0F0627');
  bgGrad.addColorStop(1, '#0B0A13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBlurredCardBackdrop(ctx, assets.bestCardImg, 0.22);

  const veil = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  veil.addColorStop(0, 'rgba(15, 6, 39, 0.74)');
  veil.addColorStop(0.45, 'rgba(15, 6, 39, 0.58)');
  veil.addColorStop(1, 'rgba(11, 10, 19, 0.9)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBokehOrbs(ctx, [
    [180, 260, 440, '#3E44FB', 0.42],
    [920, 740, 460, '#C63FF2', 0.34],
    [540, 720, 390, '#FF51FF', 0.2],
    [190, 1560, 380, '#3E44FB', 0.26],
    [890, 1740, 340, '#C63FF2', 0.24],
  ]);

  // Logo oficial mono-blanco SIN SOMBRA
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 66, 76);

  // Nombre grande + subtítulo ameno
  drawFittedText(ctx, data.trainerName, CANVAS_W / 2, 224, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 78,
    minSize: 44,
    maxWidth: 920,
    color: '#FAFAFF',
    uppercase: true,
    shadow: true,
  });

  drawFittedText(ctx, `MI 2026 EN UCIRÓN  ·  ${data.archetype.title}`, CANVAS_W / 2, 276, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 32,
    minSize: 24,
    maxWidth: 920,
    color: '#E098FF',
  });

  // Etiqueta carta protagonista
  drawFittedText(ctx, 'MI MEJOR CARTA DEL 2026', CANVAS_W / 2, 338, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    color: '#F6BE45',
  });

  // Carta protagonista (412 × 574)
  const cardW = 412;
  const cardH = 574;
  const cardX = (CANVAS_W - cardW) / 2;
  const cardY = 362;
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

  // Nombre y detalle de la mejor carta (grandes y claros)
  drawFittedText(ctx, data.bestCard?.name || 'Mi carta del año', CANVAS_W / 2, 996, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 50,
    minSize: 30,
    maxWidth: 920,
    color: '#FAFAFF',
    uppercase: true,
    shadow: true,
  });

  const bestMetaLine = [formatCardSubtitle(data.bestCard), data.howGotLabel].filter(Boolean).join(' · ');
  drawFittedText(ctx, bestMetaLine || 'Temporada 2026', CANVAS_W / 2, 1042, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 30,
    minSize: 24,
    maxWidth: 920,
    color: '#E3DDF7',
  });

  // Grilla 2×2 amplia y super legible (en vez de 3 columnas chicas)
  const gridX = 74;
  const boxGap = 24;
  const boxW = (932 - boxGap) / 2;

  // Fila 1: Sobres + Mes de ingreso
  const row1Y = 1084;
  const row1H = 148;
  const row1Cards = [
    { x: gridX, label: 'ESTE AÑO ABRÍ...', value: data.packsLabel, accent: '#E098FF' },
    { x: gridX + boxW + boxGap, label: 'ME SUMÉ EN...', value: data.joinMonthLabel, accent: '#F6BE45' },
  ];

  row1Cards.forEach((c) => {
    fillRoundedRect(ctx, c.x, row1Y, boxW, row1H, 22, 'rgba(20, 13, 48, 0.86)');
    strokeRoundedRect(ctx, c.x, row1Y, boxW, row1H, 22, 'rgba(224, 152, 255, 0.32)', 2);

    drawFittedText(ctx, c.label, c.x + boxW / 2, row1Y + 50, {
      fontFamily: FONT_BODY,
      weight: 800,
      maxSize: 28,
      minSize: 24,
      maxWidth: boxW - 36,
      color: c.accent,
    });

    drawFittedText(ctx, c.value, c.x + boxW / 2, row1Y + 114, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 44,
      minSize: 28,
      maxWidth: boxW - 36,
      color: '#FAFAFF',
      uppercase: true,
    });
  });

  // Fila 2: Set favorito + Estilo
  const row2Y = 1254;
  const row2H = 138;
  const row2Cards = [
    { x: gridX, label: 'MI SET FAVORITO', value: data.favSet, accent: '#3DFF5C' },
    { x: gridX + boxW + boxGap, label: 'MI ESTILO TCG', value: data.profileLabel, accent: '#E098FF' },
  ];

  row2Cards.forEach((c) => {
    fillRoundedRect(ctx, c.x, row2Y, boxW, row2H, 22, 'rgba(20, 13, 48, 0.86)');
    strokeRoundedRect(ctx, c.x, row2Y, boxW, row2H, 22, 'rgba(224, 152, 255, 0.28)', 2);

    drawFittedText(ctx, c.label, c.x + boxW / 2, row2Y + 48, {
      fontFamily: FONT_BODY,
      weight: 800,
      maxSize: 27,
      minSize: 23,
      maxWidth: boxW - 36,
      color: c.accent,
    });

    drawFittedText(ctx, c.value, c.x + boxW / 2, row2Y + 106, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 38,
      minSize: 24,
      maxWidth: boxW - 36,
      color: '#FAFAFF',
      uppercase: true,
    });
  });

  // Panel horizontal Objetivo 2027 (grande y limpio)
  const wishY = 1418;
  const wishH = 226;
  fillRoundedRect(ctx, 74, wishY, 932, wishH, 24, 'rgba(18, 11, 44, 0.9)');
  const wishBorder = ctx.createLinearGradient(74, wishY, 1006, wishY + wishH);
  wishBorder.addColorStop(0, 'rgba(62, 68, 251, 0.8)');
  wishBorder.addColorStop(1, 'rgba(255, 81, 255, 0.8)');
  strokeRoundedRect(ctx, 74, wishY, 932, wishH, 24, wishBorder, 2.2);

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 102, wishY + 18, 136, 190, {
    radius: 13,
    borderGradient: 'rgba(246, 190, 69, 0.8)',
    shadowColor: 'rgba(0, 0, 0, 0.5)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#F6BE45',
  });

  drawFittedText(ctx, 'EN 2027 VOY POR...', 274, wishY + 66, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    maxWidth: 696,
    color: '#F6BE45',
    align: 'left',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Carta soñada 2027', 274, wishY + 132, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 50,
    minSize: 30,
    maxWidth: 696,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'Próximo objetivo', 274, wishY + 182, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 30,
    minSize: 23,
    maxWidth: 696,
    color: '#E0D9F6',
    align: 'left',
  });

  // Mejor momento + pie grande
  drawFittedText(ctx, 'LO MEJOR DEL AÑO FUE...', CANVAS_W / 2, 1696, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 27,
    color: '#E098FF',
  });

  drawFittedText(ctx, `“${data.momentLabel}”`, CANVAS_W / 2, 1748, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 36,
    minSize: 26,
    maxWidth: 930,
    color: '#FAFAFF',
  });

  const lineGrad = ctx.createLinearGradient(160, 1788, 920, 1788);
  lineGrad.addColorStop(0, 'rgba(62, 68, 251, 0)');
  lineGrad.addColorStop(0.25, '#3E44FB');
  lineGrad.addColorStop(0.75, '#C63FF2');
  lineGrad.addColorStop(1, 'rgba(255, 81, 255, 0)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(160, 1786, 760, 3);

  drawFittedText(ctx, 'UCIRÓN TCG  ·  WWW.UCIRONTCG.AR', CANVAS_W / 2, 1844, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    color: '#E5DFF7',
  });
}

// ==========================================================================
// DISEÑO 2: DUELO 26/27 (Paleta Concursos #F6BE45 -> #FF1DB9)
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
  veil.addColorStop(1, 'rgba(15, 7, 20, 0.92)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBokehOrbs(ctx, [
    [900, 220, 440, '#F6BE45', 0.34],
    [160, 760, 440, '#FF1DB9', 0.3],
    [880, 1280, 400, '#F6BE45', 0.2],
    [220, 1740, 380, '#FF1DB9', 0.25],
  ]);

  const frameGrad = ctx.createLinearGradient(44, 44, 1036, 1876);
  frameGrad.addColorStop(0, 'rgba(246, 190, 69, 0.72)');
  frameGrad.addColorStop(0.5, 'rgba(255, 29, 185, 0.5)');
  frameGrad.addColorStop(1, 'rgba(246, 190, 69, 0.72)');
  strokeRoundedRect(ctx, 44, 44, CANVAS_W - 88, CANVAS_H - 88, 30, frameGrad, 2.4);

  // Encabezado + sello circular oficial
  drawFittedText(ctx, 'MI 2026 EN UCIRÓN', 84, 118, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    maxWidth: 700,
    color: '#F6BE45',
    align: 'left',
  });

  drawFittedText(ctx, data.trainerName, 84, 204, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 74,
    minSize: 42,
    maxWidth: 700,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
    shadow: true,
  });

  // Medalla de título dorada-magenta
  const badgeW = 520;
  const badgeH = 58;
  const badgeGrad = ctx.createLinearGradient(84, 228, 84 + badgeW, 286);
  badgeGrad.addColorStop(0, '#F6BE45');
  badgeGrad.addColorStop(1, '#FF1DB9');
  fillRoundedRect(ctx, 84, 228, badgeW, badgeH, 999, badgeGrad);
  drawFittedText(ctx, data.archetype.title, 84 + badgeW / 2, 268, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    minSize: 22,
    maxWidth: badgeW - 36,
    color: '#11071C',
    uppercase: true,
  });

  if (assets.logos.circleNeg) {
    ctx.save();
    ctx.drawImage(assets.logos.circleNeg, 824, 88, 174, 174);
    ctx.restore();
  }

  // Dos vidrieras lado a lado (2026 vs 2027)
  const panelY = 324;
  const panelW = 446;
  const panelH = 738;

  // --- Izquierda: MI HIT DEL 2026 ---
  fillRoundedRect(ctx, 78, panelY, panelW, panelH, 26, 'rgba(30, 14, 42, 0.86)');
  strokeRoundedRect(ctx, 78, panelY, panelW, panelH, 26, 'rgba(246, 190, 69, 0.72)', 2.4);

  fillRoundedRect(ctx, 108, panelY + 20, 250, 48, 999, '#F6BE45');
  drawFittedText(ctx, 'MI HIT DEL 2026', 108 + 125, panelY + 54, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 28,
    color: '#12071E',
  });

  drawPokemonCard(ctx, assets.bestCardImg, data.bestCard, 117, panelY + 86, 368, 514, {
    radius: 20,
    borderGradient: 'rgba(246, 190, 69, 0.85)',
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#F6BE45',
  });

  drawFittedText(ctx, data.bestCard?.name || 'Mejor carta 2026', 78 + panelW / 2, panelY + 654, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 38,
    minSize: 24,
    maxWidth: panelW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.bestCard) || data.howGotLabel, 78 + panelW / 2, panelY + 700, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 28,
    minSize: 20,
    maxWidth: panelW - 36,
    color: '#F6BE45',
  });

  // --- Derecha: EN 2027 VOY POR ---
  fillRoundedRect(ctx, 556, panelY, panelW, panelH, 26, 'rgba(30, 14, 42, 0.86)');
  strokeRoundedRect(ctx, 556, panelY, panelW, panelH, 26, 'rgba(255, 29, 185, 0.72)', 2.4);

  fillRoundedRect(ctx, 586, panelY + 20, 276, 48, 999, '#FF1DB9');
  drawFittedText(ctx, 'EN 2027 VOY POR', 586 + 138, panelY + 54, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 28,
    color: '#FAFAFF',
  });

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 595, panelY + 86, 368, 514, {
    radius: 20,
    borderGradient: 'rgba(255, 29, 185, 0.85)',
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#FF51FF',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Objetivo 2027', 556 + panelW / 2, panelY + 654, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 38,
    minSize: 24,
    maxWidth: panelW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'Próximo objetivo', 556 + panelW / 2, panelY + 700, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 28,
    minSize: 20,
    maxWidth: panelW - 36,
    color: '#FF9EE5',
  });

  // Grilla 2×2 amplia con solo 2 líneas grandes por bloque
  const gridY = 1094;
  const cellW = 450;
  const cellH = 160;
  const cellGap = 24;

  const passport = [
    { x: 78, y: gridY, label: 'ESTE AÑO ABRÍ...', val: data.packsLabel, accent: '#F6BE45' },
    { x: 78 + cellW + cellGap, y: gridY, label: 'ME SUMÉ EN...', val: data.joinMonthLabel, accent: '#FF6BD6' },
    { x: 78, y: gridY + cellH + 22, label: 'MI SET FAVORITO', val: data.favSet, accent: '#FF6BD6' },
    { x: 78 + cellW + cellGap, y: gridY + cellH + 22, label: 'MI ESTILO', val: data.profileLabel, accent: '#F6BE45' },
  ];

  passport.forEach((box) => {
    fillRoundedRect(ctx, box.x, box.y, cellW, cellH, 22, 'rgba(26, 12, 38, 0.88)');
    strokeRoundedRect(ctx, box.x, box.y, cellW, cellH, 22, 'rgba(246, 190, 69, 0.34)', 2);

    drawFittedText(ctx, box.label, box.x + 28, box.y + 54, {
      fontFamily: FONT_BODY,
      weight: 800,
      maxSize: 28,
      minSize: 23,
      maxWidth: cellW - 56,
      color: box.accent,
      align: 'left',
    });

    drawFittedText(ctx, box.val, box.x + 28, box.y + 122, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 44,
      minSize: 26,
      maxWidth: cellW - 56,
      color: '#FAFAFF',
      align: 'left',
      uppercase: true,
    });
  });

  // Momento favorito
  const momY = 1468;
  fillRoundedRect(ctx, 78, momY, 924, 150, 24, 'rgba(246, 190, 69, 0.14)');
  strokeRoundedRect(ctx, 78, momY, 924, 150, 24, 'rgba(246, 190, 69, 0.55)', 2);

  drawFittedText(ctx, 'LO MEJOR DEL AÑO FUE...', CANVAS_W / 2, momY + 52, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 28,
    color: '#F6BE45',
  });

  drawFittedText(ctx, data.momentLabel, CANVAS_W / 2, momY + 114, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 38,
    minSize: 26,
    maxWidth: 868,
    color: '#FAFAFF',
  });

  // Pie de marca con logo oficial mono-blanco SIN SOMBRA
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 1664, 74);
  drawFittedText(ctx, 'UCIRÓN TCG  ·  WWW.UCIRONTCG.AR', CANVAS_W / 2, 1810, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    color: '#F1DDF7',
  });
}

// ==========================================================================
// DISEÑO 3: FICHA PRO (Paleta #0047FF -> #3DFF5C, #FDE047)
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
  veil.addColorStop(0, 'rgba(9, 17, 36, 0.82)');
  veil.addColorStop(0.5, 'rgba(11, 15, 26, 0.74)');
  veil.addColorStop(1, 'rgba(7, 20, 18, 0.92)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawBokehOrbs(ctx, [
    [160, 240, 440, '#0047FF', 0.36],
    [920, 1460, 480, '#3DFF5C', 0.24],
    [880, 320, 320, '#0047FF', 0.2],
  ]);

  // Barra superior firma (#0047FF -> #3DFF5C)
  const topBarGrad = ctx.createLinearGradient(74, 78, 1006, 78);
  topBarGrad.addColorStop(0, '#0047FF');
  topBarGrad.addColorStop(1, '#3DFF5C');
  fillRoundedRect(ctx, 74, 74, 932, 12, 4, topBarGrad);

  // Encabezado grande y limpio
  drawFittedText(ctx, 'MI RESUMEN 2026', 74, 142, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    maxWidth: 660,
    color: '#3DFF5C',
    align: 'left',
  });

  drawFittedText(ctx, data.trainerName, 74, 224, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 72,
    minSize: 40,
    maxWidth: 650,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
    shadow: true,
  });

  drawFittedText(ctx, data.archetype.title, 74, 276, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 33,
    minSize: 24,
    maxWidth: 650,
    color: '#FDE047',
    align: 'left',
    uppercase: true,
  });

  // Logo oficial mono-blanco en esquina superior derecha SIN SOMBRA
  if (assets.logos.monoWhite) {
    const logoH = 84;
    const logoW = logoH * (assets.logos.monoWhite.width / assets.logos.monoWhite.height);
    ctx.save();
    ctx.drawImage(assets.logos.monoWhite, 1006 - logoW, 128, logoW, logoH);
    ctx.restore();
  }

  // División Pro: Izquierda (Carta Hit 2026) + Derecha (4 bloques grandes de 2 líneas)
  const splitY = 312;
  const leftW = 478;
  const splitH = 724;

  const boxGrad = ctx.createLinearGradient(74, splitY, 1006, splitY + splitH);
  boxGrad.addColorStop(0, '#0047FF');
  boxGrad.addColorStop(1, '#3DFF5C');

  fillRoundedRect(ctx, 74, splitY, leftW, splitH, 20, 'rgba(10, 16, 30, 0.9)');
  strokeRoundedRect(ctx, 74, splitY, leftW, splitH, 20, boxGrad, 2.4);

  fillRoundedRect(ctx, 102, splitY + 18, 250, 44, 10, 'rgba(61, 255, 92, 0.18)');
  strokeRoundedRect(ctx, 102, splitY + 18, 250, 44, 10, '#3DFF5C', 1.6);
  drawFittedText(ctx, 'MI HIT DEL 2026', 227, splitY + 50, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 27,
    color: '#3DFF5C',
  });

  drawPokemonCard(ctx, assets.bestCardImg, data.bestCard, 117, splitY + 80, 392, 540, {
    radius: 18,
    borderGradient: topBarGrad,
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#3DFF5C',
  });

  drawFittedText(ctx, data.bestCard?.name || 'Carta MVP', 74 + leftW / 2, splitY + 668, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 38,
    minSize: 24,
    maxWidth: leftW - 36,
    color: '#FAFAFF',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.bestCard) || data.howGotLabel, 74 + leftW / 2, splitY + 706, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 27,
    minSize: 20,
    maxWidth: leftW - 36,
    color: '#C2D8F2',
  });

  // Columna derecha: 4 cajas limpias con SOLO 2 líneas grandes (nada de texto micro)
  const rightX = 578;
  const rightW = 428;
  const metricGap = 18;
  const metricH = (splitH - metricGap * 3) / 4;

  const metrics = [
    { label: 'ESTE AÑO ABRÍ...', value: data.packsLabel, color: '#3DFF5C' },
    { label: 'ME SUMÉ EN...', value: data.joinMonthLabel, color: '#FDE047' },
    { label: 'MI SET FAVORITO', value: data.favSet, color: '#FAFAFF' },
    { label: 'MI ESTILO', value: data.profileLabel, color: '#FAFAFF' },
  ];

  metrics.forEach((m, idx) => {
    const my = splitY + idx * (metricH + metricGap);
    const mGrad = ctx.createLinearGradient(rightX, my, rightX + rightW, my + metricH);
    mGrad.addColorStop(0, '#0047FF');
    mGrad.addColorStop(1, '#3DFF5C');

    fillRoundedRect(ctx, rightX, my, rightW, metricH, 18, 'rgba(10, 16, 30, 0.9)');
    strokeRoundedRect(ctx, rightX, my, rightW, metricH, 18, mGrad, 2.2);

    drawFittedText(ctx, m.label, rightX + 26, my + 56, {
      fontFamily: FONT_BODY,
      weight: 800,
      maxSize: 27,
      minSize: 22,
      maxWidth: rightW - 52,
      color: '#B2CBEB',
      align: 'left',
    });

    drawFittedText(ctx, m.value, rightX + 26, my + 124, {
      fontFamily: FONT_DISPLAY,
      weight: 400,
      maxSize: 44,
      minSize: 25,
      maxWidth: rightW - 52,
      color: m.color,
      align: 'left',
      uppercase: true,
    });
  });

  // Panel horizontal Objetivo 2027
  const targetY = 1068;
  const targetH = 342;
  fillRoundedRect(ctx, 74, targetY, 932, targetH, 20, 'rgba(10, 16, 30, 0.92)');
  strokeRoundedRect(ctx, 74, targetY, 932, targetH, 20, topBarGrad, 2.4);

  drawPokemonCard(ctx, assets.wishCardImg, data.wishCard, 106, targetY + 28, 204, 286, {
    radius: 15,
    borderGradient: '#3DFF5C',
    shadowColor: 'rgba(0, 0, 0, 0.58)',
    fallbackLogo: assets.logos.circleNeg,
    accentColor: '#3DFF5C',
  });

  fillRoundedRect(ctx, 346, targetY + 32, 300, 48, 10, 'rgba(0, 71, 255, 0.3)');
  strokeRoundedRect(ctx, 346, targetY + 32, 300, 48, 10, '#3DFF5C', 1.6);
  drawFittedText(ctx, 'EN 2027 VOY POR...', 346 + 150, targetY + 66, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 27,
    color: '#3DFF5C',
  });

  drawFittedText(ctx, data.wishCard?.name || 'Objetivo 2027', 346, targetY + 148, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 52,
    minSize: 30,
    maxWidth: 626,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  drawFittedText(ctx, formatCardSubtitle(data.wishCard) || 'Próxima búsqueda', 346, targetY + 200, {
    fontFamily: FONT_BODY,
    weight: 700,
    maxSize: 31,
    minSize: 22,
    maxWidth: 626,
    color: '#C2D8F2',
    align: 'left',
  });

  // Barra de hype 2027 con texto bien legible
  drawFittedText(ctx, 'SUERTE CARGADA PARA EL 2027', 346, targetY + 262, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 27,
    maxWidth: 500,
    color: '#FDE047',
    align: 'left',
  });
  drawFittedText(ctx, '100%', 968, targetY + 262, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 29,
    color: '#3DFF5C',
    align: 'right',
  });

  fillRoundedRect(ctx, 346, targetY + 280, 622, 24, 999, 'rgba(255, 255, 255, 0.1)');
  fillRoundedRect(ctx, 346, targetY + 280, 560, 24, 999, topBarGrad);

  // Caja de momento destacado
  const footBoxY = 1444;
  fillRoundedRect(ctx, 74, footBoxY, 932, 162, 20, 'rgba(10, 16, 30, 0.9)');
  strokeRoundedRect(ctx, 74, footBoxY, 932, 162, 20, 'rgba(61, 255, 92, 0.42)', 2);

  drawFittedText(ctx, 'LO MEJOR DEL AÑO FUE...', 110, footBoxY + 54, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 28,
    color: '#3DFF5C',
    align: 'left',
  });

  drawFittedText(ctx, data.momentLabel, 110, footBoxY + 120, {
    fontFamily: FONT_DISPLAY,
    weight: 400,
    maxSize: 38,
    minSize: 25,
    maxWidth: 860,
    color: '#FAFAFF',
    align: 'left',
    uppercase: true,
  });

  // Pie de marca con barra firma + logo oficial mono-blanco SIN SOMBRA
  fillRoundedRect(ctx, 74, 1644, 932, 10, 4, topBarGrad);
  drawCleanLogo(ctx, assets.logos.monoWhite, CANVAS_W / 2, 1678, 72);
  drawFittedText(ctx, 'UCIRÓN TCG  ·  WWW.UCIRONTCG.AR', CANVAS_W / 2, 1816, {
    fontFamily: FONT_BODY,
    weight: 800,
    maxSize: 30,
    color: '#C2D8F2',
  });
}

// ==========================================================================
// API principal: genera las 3 imágenes 1080×1920 como PNG Blobs + DataURLs
// ==========================================================================
export async function renderAllWrappedDesigns(data) {
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.all([
        document.fonts.load('400 48px "Marcellus"'),
        document.fonts.load('700 32px "Dosis"'),
        document.fonts.ready,
      ]);
    } catch {
      // Continuar si el navegador no soporta font.load parcial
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
    { key: 'destello', suffix: 'clasico', draw: renderDestello },
    { key: 'dorada', suffix: 'duelo-26-27', draw: renderDorada },
    { key: 'analisis', suffix: 'ficha-pro', draw: renderAnalisis },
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
