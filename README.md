# Uciron TCG — Wrapped 2026 (`wrapped.ucirontcg.ar`)

Web estática **100% sin backend** para que la comunidad de WhatsApp de **Uciron TCG** arme su resumen Pokémon TCG 2026 y descargue 3 diseños distintos en `1080×1920` listos para compartir en WhatsApp o Instagram Stories.

## Características
- **Identidad oficial de Uciron TCG:** Tipografías `Marcellus` (fallback web de *Albertus Nova*) y `Dosis` (fallback web de *Aristotelica Pro Condensed*), logos PNG oficiales sin redibujar y las 3 paletas oficiales (*Paleta 01*, *Concursos* y *Plantilla Análisis*).
- **Cuestionario 2026 en 7 pasos:** Nombre/apodo, mes de ingreso en 2026 (enero a diciembre), sobres abiertos, mejor carta del 2026, carta objetivo 2027, perfil + expansión favorita oficial de 2026 (*Ascended Heroes*, *Perfect Order*, *Chaos Rising*, *Pitch Black*, *30th Celebration*, *Delta Reign*, *Sobres Japoneses* u *Otra*) y mejor momento en la comunidad.
- **Buscador oficial de cartas:** Integración directa client-side con **TCGdex v2** (`api.tcgdex.net` / `assets.tcgdex.net`) + carga manual / foto propia de respaldo.
- **3 diseños descargables en `1080×1920`:**
  1. **Destello Ucirón** *(Paleta 01)*
  2. **Edición Dorada** *(Paleta Concursos · Duelo 2026 vs 2027)*
  3. **Modo Análisis** *(Plantilla Análisis · Ficha Pro)*
- **Descarga individual o completa:** PNG individual, pack `.ZIP` con las 3 imágenes armado en el navegador, descarga de las 3 PNG por separado o botón nativo *Compartir* en celulares compatibles.

## Estructura
```text
UciWrapped/
├── firebase.json
├── .github/workflows/firebase-hosting-deploy.yml
└── public/
    ├── index.html
    ├── styles.css
    ├── assets/
    │   ├── favicon.png
    │   └── logos/
    └── js/
        ├── app.js
        ├── tcgdex.js
        ├── wrapped-renderer.js
        └── zip.js
```

## Publicar en Firebase Hosting (`wrapped.ucirontcg.ar`)

### Opción A — Desde consola con Firebase CLI
```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add   # Elegir tu proyecto Firebase
npx -y firebase-tools@latest deploy --only hosting
```

### Opción B — Automático desde GitHub Actions
1. En Firebase Console → **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada**.
2. En este repo de GitHub → **Settings → Secrets and variables → Actions**:
   - Secret: `FIREBASE_SERVICE_ACCOUNT` (contenido del JSON).
   - Variable: `FIREBASE_PROJECT_ID` (ID del proyecto Firebase).

### Conectar el subdominio `wrapped.ucirontcg.ar`
1. En Firebase Console → **Hosting → Agregar dominio personalizado**.
2. Ingresá `wrapped.ucirontcg.ar`.
3. Agregá en el panel DNS de `ucirontcg.ar` los registros `A` / `TXT` que indica Firebase (para un subdominio suele ser un registro `A` o `CNAME` apuntando a Firebase Hosting).
4. Una vez verificado, Firebase emite el certificado SSL HTTPS automáticamente.
