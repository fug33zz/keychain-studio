const state = {
  project: null,
  palette: [],
  labelPixels: null,
  originalLabelPixels: null,
  labelWidth: 0,
  labelHeight: 0,
  lugX: 0.22,
  lugY: 0.04,
  draggingLug: false,
  transform: null,
  activeTool: "remove",
  brushHover: null,
  activeStroke: null,
  undoStack: [],
  redoStack: [],
};

const $ = (selector) => document.querySelector(selector);
const setDisabled = (selector, disabled) => { const element = $(selector); if (element) element.disabled = disabled; };
const uploadView = $("#upload-view");
const studioView = $("#studio-view");
const uploadForm = $("#upload-form");
const fileInput = $("#artwork-file");
const dropZone = $("#drop-zone");
const emptyUploadState = $("#empty-upload-state");
const uploadPreview = $("#upload-preview");
const uploadPreviewImage = $("#upload-preview-image");
const canvas = $("#preview-canvas");
const context = canvas.getContext("2d");
const message = $("#message");
const browserBuild = "vector-4";
const translations = {
  en: { flag: "🇬🇧", status: "Browser-only", heroEyebrow: "Artwork to manufacturing geometry", heroTitle: "Turn a flat illustration into a multicolour keychain.", heroText: "Reduce colours, place the lug, set the physical dimensions, and export aligned bodies for multicolour FDM printing.", stepUpload: "Upload artwork", stepColours: "Refine colours", stepGeometry: "Configure geometry", stepExport: "Export & validate", dropArtwork: "Drop artwork here", fileTypes: "PNG, JPEG or WebP · up to 15 MB", chooseImage: "Choose image", chooseAnother: "Choose another image", colourCount: "Initial colour count", analyse: "Analyse artwork", privacy: "Your artwork stays in this browser and is not uploaded. Background removal works best with transparent or uniform backgrounds.", projectEditor: "Project editor", setup: "Keychain setup", palette: "Filament palette", dimensions: "Dimensions", artworkHeight: "Artwork height", artworkDepth: "Artwork depth", backingDepth: "Backing depth", lugDepth: "Lug depth", matchingEdge: "Matching edge", keyringLug: "Keyring lug", dragRing: "Drag the ring directly on the preview.", holeDiameter: "Hole diameter", holeWall: "Wall around hole", lugFilament: "Lug filament", estimatedBody: "Estimated body", validateExport: "Validate & export", downloadHelp: "Downloads a multibody 3MF for slicer inspection.", frontArtwork: "Front artwork", dragLug: "Drag the lug to reposition it", faceDown: "Face-down manufacturing view", colour: "Colour", ready: "Ready to analyse", analysing: "Analysing…", building: "Building geometry…", constructing: "Constructing shared boundaries and validating meshes…", selectImage: "Please choose a PNG, JPEG, or WebP image.", exportDone: "3MF downloaded in {time} ms: {bodies} bodies and {triangles} triangles. Inspect it in your slicer before printing." },
  es: { flag: "🇪🇸", status: "Solo navegador", heroEyebrow: "Del diseño a la geometría de fabricación", heroTitle: "Convierte una ilustración plana en un llavero multicolor.", heroText: "Reduce colores, coloca la anilla, define las dimensiones físicas y exporta cuerpos alineados para impresión FDM multicolor.", stepUpload: "Subir diseño", stepColours: "Ajustar colores", stepGeometry: "Configurar geometría", stepExport: "Exportar y validar", dropArtwork: "Suelta aquí el diseño", fileTypes: "PNG, JPEG o WebP · hasta 15 MB", chooseImage: "Elegir imagen", chooseAnother: "Elegir otra imagen", colourCount: "Número inicial de colores", analyse: "Analizar diseño", privacy: "Tu diseño permanece en este navegador y no se sube. La eliminación del fondo funciona mejor con fondos transparentes o uniformes.", projectEditor: "Editor del proyecto", setup: "Configuración del llavero", palette: "Paleta de filamentos", dimensions: "Dimensiones", artworkHeight: "Altura del diseño", artworkDepth: "Grosor del diseño", backingDepth: "Grosor trasero", lugDepth: "Grosor de la anilla", matchingEdge: "Borde coincidente", keyringLug: "Anilla del llavero", dragRing: "Arrastra la anilla directamente en la vista previa.", holeDiameter: "Diámetro del agujero", holeWall: "Pared alrededor del agujero", lugFilament: "Filamento de la anilla", estimatedBody: "Cuerpo estimado", validateExport: "Validar y exportar", downloadHelp: "Descarga un 3MF multicuerpo para revisarlo en el laminador.", frontArtwork: "Diseño frontal", dragLug: "Arrastra la anilla para recolocarla", faceDown: "Vista de fabricación boca abajo", colour: "Color", ready: "Listo para analizar", analysing: "Analizando…", building: "Creando geometría…", constructing: "Construyendo límites compartidos y validando mallas…", selectImage: "Elige una imagen PNG, JPEG o WebP.", exportDone: "3MF descargado en {time} ms: {bodies} cuerpos y {triangles} triángulos. Revísalo en el laminador antes de imprimir." },
  fr: { flag: "🇫🇷", status: "Dans le navigateur", heroEyebrow: "De l’illustration à la géométrie de fabrication", heroTitle: "Transformez une illustration plane en porte-clés multicolore.", heroText: "Réduisez les couleurs, placez l’anneau, réglez les dimensions et exportez des corps alignés pour l’impression FDM multicolore.", stepUpload: "Importer l’image", stepColours: "Ajuster les couleurs", stepGeometry: "Configurer la géométrie", stepExport: "Exporter et valider", dropArtwork: "Déposez l’image ici", fileTypes: "PNG, JPEG ou WebP · jusqu’à 15 Mo", chooseImage: "Choisir une image", chooseAnother: "Choisir une autre image", colourCount: "Nombre initial de couleurs", analyse: "Analyser l’image", privacy: "Votre image reste dans ce navigateur et n’est pas envoyée. La suppression du fond fonctionne mieux avec un fond transparent ou uniforme.", projectEditor: "Éditeur de projet", setup: "Configuration du porte-clés", palette: "Palette de filaments", dimensions: "Dimensions", artworkHeight: "Hauteur de l’image", artworkDepth: "Épaisseur de l’image", backingDepth: "Épaisseur du dos", lugDepth: "Épaisseur de l’anneau", matchingEdge: "Bord assorti", keyringLug: "Anneau du porte-clés", dragRing: "Faites glisser l’anneau dans l’aperçu.", holeDiameter: "Diamètre du trou", holeWall: "Paroi autour du trou", lugFilament: "Filament de l’anneau", estimatedBody: "Corps estimé", validateExport: "Valider et exporter", downloadHelp: "Télécharge un fichier 3MF multicorps à inspecter dans le trancheur.", frontArtwork: "Illustration avant", dragLug: "Faites glisser l’anneau pour le repositionner", faceDown: "Vue de fabrication face contre plateau", colour: "Couleur", ready: "Prêt à analyser", analysing: "Analyse…", building: "Création de la géométrie…", constructing: "Construction des limites partagées et validation des maillages…", selectImage: "Choisissez une image PNG, JPEG ou WebP.", exportDone: "3MF téléchargé en {time} ms : {bodies} corps et {triangles} triangles. Inspectez-le dans le trancheur avant impression." },
  de: { flag: "🇩🇪", status: "Nur im Browser", heroEyebrow: "Vom Motiv zur Fertigungsgeometrie", heroTitle: "Verwandle eine flache Illustration in einen mehrfarbigen Schlüsselanhänger.", heroText: "Farben reduzieren, Öse platzieren, Abmessungen festlegen und ausgerichtete Körper für den mehrfarbigen FDM-Druck exportieren.", stepUpload: "Motiv hochladen", stepColours: "Farben anpassen", stepGeometry: "Geometrie einstellen", stepExport: "Exportieren und prüfen", dropArtwork: "Motiv hier ablegen", fileTypes: "PNG, JPEG oder WebP · bis 15 MB", chooseImage: "Bild auswählen", chooseAnother: "Anderes Bild auswählen", colourCount: "Anfängliche Farbanzahl", analyse: "Motiv analysieren", privacy: "Dein Motiv bleibt in diesem Browser und wird nicht hochgeladen. Die Hintergrundentfernung funktioniert am besten bei transparenten oder einfarbigen Hintergründen.", projectEditor: "Projekteditor", setup: "Schlüsselanhänger einrichten", palette: "Filamentpalette", dimensions: "Abmessungen", artworkHeight: "Motivhöhe", artworkDepth: "Motivstärke", backingDepth: "Rückseitenstärke", lugDepth: "Ösenstärke", matchingEdge: "Passender Rand", keyringLug: "Schlüsselringöse", dragRing: "Ziehe die Öse direkt in der Vorschau.", holeDiameter: "Lochdurchmesser", holeWall: "Wand um das Loch", lugFilament: "Ösenfilament", estimatedBody: "Geschätzter Körper", validateExport: "Prüfen und exportieren", downloadHelp: "Lädt eine Mehrkörper-3MF zur Prüfung im Slicer herunter.", frontArtwork: "Vorderes Motiv", dragLug: "Ziehe die Öse an die gewünschte Position", faceDown: "Fertigungsansicht mit Sichtseite nach unten", colour: "Farbe", ready: "Bereit zur Analyse", analysing: "Analyse läuft…", building: "Geometrie wird erstellt…", constructing: "Gemeinsame Grenzen werden erstellt und Netze geprüft…", selectImage: "Bitte wähle ein PNG-, JPEG- oder WebP-Bild.", exportDone: "3MF in {time} ms heruntergeladen: {bodies} Körper und {triangles} Dreiecke. Vor dem Drucken im Slicer prüfen." },
};
const toolTranslations = {
  en: { maskTools: "Artwork correction", maskHelp: "Paint to remove background mistakes, restore the original analysis, or assign a filament colour.", removeBrush: "Remove", restoreBrush: "Restore", recolourBrush: "Recolour", moveLug: "Move lug", targetColour: "Target filament colour", brushSize: "Brush size", undo: "Undo", redo: "Redo", resetEdits: "Reset all corrections", noEdits: "No correction edits yet.", editCount: "{count} correction action(s).", removeMode: "Remove brush active", restoreMode: "Restore brush active", recolourMode: "Recolour brush active", lugMode: "Lug movement active" },
  es: { maskTools: "Corrección del diseño", maskHelp: "Pinta para eliminar errores del fondo, restaurar el análisis original o asignar un color de filamento.", removeBrush: "Eliminar", restoreBrush: "Restaurar", recolourBrush: "Recolorear", moveLug: "Mover anilla", targetColour: "Color de filamento objetivo", brushSize: "Tamaño del pincel", undo: "Deshacer", redo: "Rehacer", resetEdits: "Restablecer correcciones", noEdits: "Aún no hay correcciones.", editCount: "{count} acción(es) de corrección.", removeMode: "Pincel de eliminación activo", restoreMode: "Pincel de restauración activo", recolourMode: "Pincel de recoloreado activo", lugMode: "Movimiento de anilla activo" },
  fr: { maskTools: "Correction de l’illustration", maskHelp: "Peignez pour supprimer les erreurs du fond, restaurer l’analyse d’origine ou attribuer une couleur de filament.", removeBrush: "Supprimer", restoreBrush: "Restaurer", recolourBrush: "Recolorer", moveLug: "Déplacer l’anneau", targetColour: "Couleur de filament cible", brushSize: "Taille du pinceau", undo: "Annuler", redo: "Rétablir", resetEdits: "Réinitialiser les corrections", noEdits: "Aucune correction pour le moment.", editCount: "{count} action(s) de correction.", removeMode: "Pinceau de suppression actif", restoreMode: "Pinceau de restauration actif", recolourMode: "Pinceau de recoloration actif", lugMode: "Déplacement de l’anneau actif" },
  de: { maskTools: "Motivkorrektur", maskHelp: "Male, um Hintergrundfehler zu entfernen, die ursprüngliche Analyse wiederherzustellen oder eine Filamentfarbe zuzuweisen.", removeBrush: "Entfernen", restoreBrush: "Wiederherstellen", recolourBrush: "Umfärben", moveLug: "Öse bewegen", targetColour: "Zielfilamentfarbe", brushSize: "Pinselgröße", undo: "Rückgängig", redo: "Wiederholen", resetEdits: "Alle Korrekturen zurücksetzen", noEdits: "Noch keine Korrekturen.", editCount: "{count} Korrekturschritt(e).", removeMode: "Entfernungspinsel aktiv", restoreMode: "Wiederherstellungspinsel aktiv", recolourMode: "Umfärbepinsel aktiv", lugMode: "Ösenbewegung aktiv" },
};
Object.assign(toolTranslations.en, { v2Preview: "V2 Preview", fillTool: "Fill region", fillMode: "Fill tool active: click a connected region" });
Object.assign(toolTranslations.es, { v2Preview: "Vista previa V2", fillTool: "Rellenar zona", fillMode: "Relleno activo: pulsa una zona conectada" });
Object.assign(toolTranslations.fr, { v2Preview: "Aperçu V2", fillTool: "Remplir la zone", fillMode: "Remplissage actif : cliquez sur une zone connectée" });
Object.assign(toolTranslations.de, { v2Preview: "V2-Vorschau", fillTool: "Bereich füllen", fillMode: "Füllwerkzeug aktiv: zusammenhängenden Bereich anklicken" });
Object.assign(toolTranslations.en, { addFilament: "Add filament", removeFilament: "Remove filament", filamentLimit: "A maximum of 8 filaments is supported.", filamentMinimum: "At least 2 filaments are required." });
Object.assign(toolTranslations.es, { addFilament: "Añadir filamento", removeFilament: "Eliminar filamento", filamentLimit: "Se admite un máximo de 8 filamentos.", filamentMinimum: "Se necesitan al menos 2 filamentos." });
Object.assign(toolTranslations.fr, { addFilament: "Ajouter un filament", removeFilament: "Supprimer le filament", filamentLimit: "Un maximum de 8 filaments est pris en charge.", filamentMinimum: "Au moins 2 filaments sont requis." });
Object.assign(toolTranslations.de, { addFilament: "Filament hinzufügen", removeFilament: "Filament entfernen", filamentLimit: "Es werden höchstens 8 Filamente unterstützt.", filamentMinimum: "Mindestens 2 Filamente sind erforderlich." });
Object.keys(toolTranslations).forEach((language) => Object.assign(translations[language], toolTranslations[language]));
let currentLanguage = localStorage.getItem("keychain-language") || (navigator.language || "en").slice(0, 2);
if (!translations[currentLanguage]) currentLanguage = "en";
const t = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), translations[currentLanguage][key] || translations.en[key] || key);

function applyLanguage(language) {
  currentLanguage = translations[language] ? language : "en";
  localStorage.setItem("keychain-language", currentLanguage);
  document.documentElement.lang = currentLanguage;
  document.querySelectorAll("[data-i18n]").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $("#language-select").value = currentLanguage;
  $("#language-flag").textContent = translations[currentLanguage].flag;
  uploadForm.querySelector("button[type=submit]").dataset.label = t("analyse");
  $("#export-button").dataset.label = t("validateExport");
  if (state.project) renderPalette();
  updateEditorControls();
}

function setMessage(text, kind = "") {
  message.textContent = text;
  message.className = `message ${kind}`;
}

function setBusy(button, busy, label) {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? label : button.dataset.label;
}

function readableFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function showSelectedFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    alert(t("selectImage"));
    fileInput.value = "";
    return;
  }
  if (state.uploadPreviewUrl) URL.revokeObjectURL(state.uploadPreviewUrl);
  state.uploadPreviewUrl = URL.createObjectURL(file);
  uploadPreviewImage.src = state.uploadPreviewUrl;
  $("#upload-filename").textContent = file.name;
  $("#upload-file-meta").textContent = `${readableFileSize(file.size)} · ${t("ready")}`;
  emptyUploadState.classList.add("hidden");
  uploadPreview.classList.remove("hidden");
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function paletteMap() {
  return new Map(state.palette.map((item) => [item.id, hexToRgb(item.hex)]));
}

async function loadLabelPixels(url) {
  const image = new Image();
  image.src = `${url}?v=${Date.now()}`;
  await image.decode();
  const offscreen = document.createElement("canvas");
  offscreen.width = image.naturalWidth;
  offscreen.height = image.naturalHeight;
  const offContext = offscreen.getContext("2d", { willReadFrequently: true });
  offContext.drawImage(image, 0, 0);
  state.labelPixels = offContext.getImageData(0, 0, offscreen.width, offscreen.height).data;
  state.labelWidth = offscreen.width;
  state.labelHeight = offscreen.height;
}

function analyseInBrowser(file, colourCount) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./browser-engine.worker.js?v=analysis-2", import.meta.url), { type: "module" });
    worker.addEventListener("message", (event) => {
      worker.terminate();
      if (event.data.ok) resolve(event.data.result);
      else reject(new Error(event.data.error));
    }, { once: true });
    worker.addEventListener("error", (event) => {
      worker.terminate();
      reject(new Error(event.message || "Browser analysis worker failed"));
    }, { once: true });
    worker.postMessage({ file, colourCount });
  });
}

async function exportInBrowser(labels, width, height, settings) {
  const exporterUrl = new URL(`./browser-export.worker.js?v=${browserBuild}`, import.meta.url);
  const exporter = await import(exporterUrl.href);
  const started = performance.now();
  const result = exporter.create3mf(labels, width, height, settings);
  return { file: result.output, summary: { ...result.summary, elapsed_ms: Math.round(performance.now() - started) } };
}

function artworkBitmap() {
  const output = document.createElement("canvas");
  output.width = state.labelWidth;
  output.height = state.labelHeight;
  const out = output.getContext("2d");
  const image = out.createImageData(output.width, output.height);
  const colours = paletteMap();
  const totalPixels = output.width * output.height;
  const distance = new Float32Array(totalPixels);
  distance.fill(1e6);
  for (let index = 0; index < state.labelPixels.length; index += 4) {
    const label = state.labelPixels[index];
    const colour = colours.get(label);
    const pixel = index / 4;
    if (!colour || label === 0) {
      distance[pixel] = 0;
      continue;
    }
    image.data[index] = colour[0];
    image.data[index + 1] = colour[1];
    image.data[index + 2] = colour[2];
    image.data[index + 3] = 255;
    const x = pixel % output.width;
    const y = Math.floor(pixel / output.width);
    if (x === 0 || y === 0 || x === output.width - 1 || y === output.height - 1) distance[pixel] = 1;
  }
  // Approximate an inward Euclidean distance transform so the editor shows
  // the same backing-colour perimeter wrap that manufacturing export applies.
  const width = output.width;
  const height = output.height;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (x > 0) distance[i] = Math.min(distance[i], distance[i - 1] + 1);
      if (y > 0) distance[i] = Math.min(distance[i], distance[i - width] + 1);
      if (x > 0 && y > 0) distance[i] = Math.min(distance[i], distance[i - width - 1] + 1.414);
      if (x + 1 < width && y > 0) distance[i] = Math.min(distance[i], distance[i - width + 1] + 1.414);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      if (x + 1 < width) distance[i] = Math.min(distance[i], distance[i + 1] + 1);
      if (y + 1 < height) distance[i] = Math.min(distance[i], distance[i + width] + 1);
      if (x + 1 < width && y + 1 < height) distance[i] = Math.min(distance[i], distance[i + width + 1] + 1.414);
      if (x > 0 && y + 1 < height) distance[i] = Math.min(distance[i], distance[i + width - 1] + 1.414);
    }
  }
  const borderPixels = Number($("#edge-border").value) / (Number($("#target-height").value) / height);
  const rimId = Number($("#lug-colour").value || state.project.lug_colour_id);
  const rimColour = colours.get(rimId);
  for (let pixel = 0; pixel < totalPixels; pixel++) {
    const index = pixel * 4;
    if (image.data[index + 3] && distance[pixel] <= borderPixels) {
      image.data[index] = rimColour[0];
      image.data[index + 1] = rimColour[1];
      image.data[index + 2] = rimColour[2];
    }
  }
  out.putImageData(image, 0, 0);
  return output;
}

function resizeCanvas() {
  const box = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(500, Math.round(box.width * ratio));
  const height = Math.max(500, Math.round(box.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

function drawPreview() {
  if (!state.labelPixels) return;
  resizeCanvas();
  context.clearRect(0, 0, canvas.width, canvas.height);
  const padding = Math.min(canvas.width, canvas.height) * 0.12;
  const scale = Math.min((canvas.width - 2 * padding) / state.labelWidth, (canvas.height - 2 * padding) / state.labelHeight);
  const width = state.labelWidth * scale;
  const height = state.labelHeight * scale;
  const left = (canvas.width - width) / 2;
  const top = (canvas.height - height) / 2;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(artworkBitmap(), left, top, width, height);

  const targetHeight = Number($("#target-height").value);
  const mmToCanvas = height / targetHeight;
  const holeRadius = Number($("#hole-size").value) * mmToCanvas / 2;
  const outerRadius = (Number($("#hole-size").value) / 2 + Number($("#lug-wall").value)) * mmToCanvas;
  const cx = left + state.lugX * width;
  const cy = top + state.lugY * height;
  const selectedId = Number($("#lug-colour").value || state.project.lug_colour_id);
  const selected = state.palette.find((item) => item.id === selectedId) || state.palette[0];
  context.beginPath(); context.arc(cx, cy, outerRadius, 0, Math.PI * 2); context.fillStyle = selected.hex; context.fill();
  context.beginPath(); context.arc(cx, cy, holeRadius, 0, Math.PI * 2); context.fillStyle = "#f8f8f3"; context.fill();
  context.strokeStyle = "rgba(23,33,28,.6)"; context.lineWidth = 2 * (window.devicePixelRatio || 1); context.stroke();
  state.transform = { left, top, width, height, cx, cy, outerRadius };
  if (state.brushHover && state.activeTool !== "lug") {
    const radius = state.activeTool === "fill" ? 9 * (window.devicePixelRatio || 1) : Number($("#brush-size").value) * scale / 2;
    const target = state.palette.find((item) => item.id === Number($("#recolour-target").value));
    context.beginPath();
    context.arc(state.brushHover.x, state.brushHover.y, radius, 0, Math.PI * 2);
    context.fillStyle = state.activeTool === "remove" ? "rgba(255,255,255,.72)" : state.activeTool === "restore" ? "rgba(25,115,74,.35)" : target?.hex || "rgba(50,90,180,.5)";
    context.fill();
    context.strokeStyle = state.activeTool === "remove" ? "#a52e2e" : "#17211c";
    context.lineWidth = 2.5 * (window.devicePixelRatio || 1);
    context.stroke();
    context.beginPath(); context.arc(state.brushHover.x, state.brushHover.y, 2 * (window.devicePixelRatio || 1), 0, Math.PI * 2); context.fillStyle = "white"; context.fill();
  }
  updateDimensionSummary();
}

function renderPalette() {
  const list = $("#palette-list");
  const lugSelect = $("#lug-colour");
  const recolourSelect = $("#recolour-target");
  const previousRecolour = recolourSelect.value;
  list.replaceChildren();
  lugSelect.replaceChildren();
  recolourSelect.replaceChildren();
  const counts = new Map();
  if (state.labelPixels) for (let offset = 0; offset < state.labelPixels.length; offset += 4) counts.set(state.labelPixels[offset], (counts.get(state.labelPixels[offset]) || 0) + 1);
  const foregroundTotal = [...counts.entries()].reduce((sum, [id, count]) => sum + (id ? count : 0), 0);
  state.palette.forEach((item) => {
    item.area_percent = foregroundTotal ? Math.round((counts.get(item.id) || 0) / foregroundTotal * 10000) / 100 : 0;
    const displayName = `${t("colour")} ${item.id}`;
    const row = document.createElement("div");
    row.className = "palette-item";
    row.innerHTML = `<input type="color" value="${item.hex}" aria-label="${displayName}"><div class="palette-name"><strong>${displayName}</strong><small>${item.hex}</small></div><span class="palette-area">${item.area_percent}%</span><button class="palette-remove" type="button" title="${t("removeFilament")}" aria-label="${t("removeFilament")} ${displayName}">×</button>`;
    const input = row.querySelector("input");
    input.addEventListener("input", () => {
      item.hex = input.value.toUpperCase();
      row.querySelector("small").textContent = item.hex;
      drawPreview();
    });
    const removeButton = row.querySelector(".palette-remove");
    if (removeButton) { removeButton.disabled = state.palette.length <= 2; removeButton.addEventListener("click", () => removeFilament(item.id)); }
    list.append(row);
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = `${displayName} · ${item.hex}`;
    lugSelect.append(option);
    recolourSelect.append(option.cloneNode(true));
  });
  lugSelect.value = String(state.project.lug_colour_id);
  recolourSelect.value = previousRecolour || String(state.project.lug_colour_id);
  setDisabled("#add-filament", state.palette.length >= 8);
  updateRecolourSwatch();
}

function paletteSnapshot() { return state.palette.map((item) => ({ ...item })); }

function nextFilamentHex() {
  const choices = ["#E63946", "#9B5DE5", "#00A896", "#3A86FF", "#F15BB5", "#8AC926", "#6D597A", "#FF006E"];
  return choices.find((hex) => !state.palette.some((item) => item.hex.toUpperCase() === hex)) || "#888888";
}

function addFilament() {
  if (state.palette.length >= 8) return setMessage(t("filamentLimit"), "error");
  const before = paletteSnapshot();
  const usedIds = new Set(state.palette.map((item) => item.id));
  let id = 1; while (usedIds.has(id)) id++;
  state.palette.push({ id, name: `Colour ${id}`, hex: nextFilamentHex(), area_percent: 0 });
  state.undoStack.push({ pixels: [], paletteBefore: before, paletteAfter: paletteSnapshot() });
  state.redoStack = [];
  renderPalette(); updateEditorControls(); drawPreview();
}

function removeFilament(id) {
  if (state.palette.length <= 2) return setMessage(t("filamentMinimum"), "error");
  const before = paletteSnapshot();
  const replacement = Number($("#recolour-target").value) === id ? state.palette.find((item) => item.id !== id).id : Number($("#recolour-target").value);
  const pixels = [];
  for (let pixel = 0; pixel < state.labelWidth * state.labelHeight; pixel++) if (state.labelPixels[pixel * 4] === id) pixels.push({ pixel, before: id, after: replacement });
  state.palette = state.palette.filter((item) => item.id !== id);
  const lugBefore = state.project.lug_colour_id;
  if (state.project.lug_colour_id === id) state.project.lug_colour_id = replacement;
  pixels.forEach((change) => { state.labelPixels[change.pixel * 4] = replacement; });
  state.undoStack.push({ pixels, paletteBefore: before, paletteAfter: paletteSnapshot(), lugBefore, lugAfter: state.project.lug_colour_id });
  state.redoStack = [];
  renderPalette(); updateEditorControls(); drawPreview();
}

function updateDimensionSummary() {
  if (!state.project) return;
  const height = Number($("#target-height").value);
  const width = height * state.project.width_px / state.project.height_px;
  const depth = Number($("#artwork-depth").value) + Number($("#backing-depth").value);
  $("#dimension-summary").textContent = `${width.toFixed(1)} × ${height.toFixed(1)} × ${depth.toFixed(1)} mm + lug`;
}

async function analyseArtwork(event) {
  event.preventDefault();
  if (!fileInput.files.length) return;
  const button = uploadForm.querySelector("button[type=submit]");
  setBusy(button, true, t("analysing"));
  try {
    const result = await analyseInBrowser(fileInput.files[0], Number($("#colour-count").value));
    state.labelPixels = result.labels;
    state.originalLabelPixels = new Uint8ClampedArray(result.labels);
    state.labelWidth = result.width_px;
    state.labelHeight = result.height_px;
    state.undoStack = [];
    state.redoStack = [];
    state.project = result;
    state.palette = result.palette.map((item) => ({ ...item }));
    renderPalette();
    uploadView.classList.add("hidden");
    studioView.classList.remove("hidden");
    requestAnimationFrame(drawPreview);
  } catch (error) {
    alert(error.message);
  } finally {
    setBusy(button, false);
  }
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const scaleY = canvas.height / bounds.height;
  return { x: (event.clientX - bounds.left) * scaleX, y: (event.clientY - bounds.top) * scaleY };
}

function updateEditorControls() {
  document.querySelectorAll("[data-tool]").forEach((button) => button.classList.toggle("active", button.dataset.tool === state.activeTool));
  setDisabled("#undo-button", state.undoStack.length === 0);
  setDisabled("#redo-button", state.redoStack.length === 0);
  setDisabled("#reset-edits", state.undoStack.length === 0);
  if ($("#edit-status")) $("#edit-status").textContent = state.undoStack.length ? t("editCount", { count: state.undoStack.length }) : t("noEdits");
  canvas.style.cursor = state.activeTool === "lug" ? "grab" : "none";
}

function updateRecolourSwatch() {
  const target = state.palette.find((item) => item.id === Number($("#recolour-target").value));
  $("#recolour-swatch").style.backgroundColor = target?.hex || "transparent";
  drawPreview();
}

function labelPoint(point) {
  if (!state.transform) return null;
  const x = Math.floor((point.x - state.transform.left) / state.transform.width * state.labelWidth);
  const y = Math.floor((point.y - state.transform.top) / state.transform.height * state.labelHeight);
  return x >= 0 && y >= 0 && x < state.labelWidth && y < state.labelHeight ? { x, y } : null;
}

function paintAt(point) {
  const centre = labelPoint(point);
  if (!centre || !state.activeStroke) return;
  const radius = Number($("#brush-size").value) / 2;
  const radius2 = radius * radius;
  const x0 = Math.max(0, Math.floor(centre.x - radius));
  const x1 = Math.min(state.labelWidth - 1, Math.ceil(centre.x + radius));
  const y0 = Math.max(0, Math.floor(centre.y - radius));
  const y1 = Math.min(state.labelHeight - 1, Math.ceil(centre.y + radius));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if ((x - centre.x) ** 2 + (y - centre.y) ** 2 > radius2) continue;
    const pixel = y * state.labelWidth + x;
    const offset = pixel * 4;
    const next = state.activeTool === "remove" ? 0 : state.activeTool === "restore" ? state.originalLabelPixels[offset] : Number($("#recolour-target").value);
    const current = state.labelPixels[offset];
    if (current === next) continue;
    if (!state.activeStroke.changes.has(pixel)) state.activeStroke.changes.set(pixel, { before: current, after: next });
    else state.activeStroke.changes.get(pixel).after = next;
    state.labelPixels[offset] = next;
  }
  state.activeStroke.last = centre;
  drawPreview();
}

function paintLine(point) {
  const next = labelPoint(point);
  const previous = state.activeStroke?.last;
  if (!next || !previous) return paintAt(point);
  const steps = Math.max(1, Math.ceil(Math.hypot(next.x - previous.x, next.y - previous.y) / Math.max(1, Number($("#brush-size").value) / 4)));
  for (let step = 1; step <= steps; step++) {
    const x = previous.x + (next.x - previous.x) * step / steps;
    const y = previous.y + (next.y - previous.y) * step / steps;
    const canvasPoint = { x: state.transform.left + x / state.labelWidth * state.transform.width, y: state.transform.top + y / state.labelHeight * state.transform.height };
    paintAt(canvasPoint);
  }
}

function fillRegion(point) {
  const start = labelPoint(point);
  if (!start) return;
  const startPixel = start.y * state.labelWidth + start.x;
  const source = state.labelPixels[startPixel * 4];
  const target = Number($("#recolour-target").value);
  if (source === target) return;
  const seen = new Uint8Array(state.labelWidth * state.labelHeight);
  const queue = new Int32Array(seen.length);
  const changes = [];
  let head = 0, tail = 0;
  seen[startPixel] = 1; queue[tail++] = startPixel;
  while (head < tail) {
    const pixel = queue[head++], x = pixel % state.labelWidth;
    if (state.labelPixels[pixel * 4] !== source) continue;
    changes.push({ pixel, before: source, after: target });
    const neighbours = [pixel - state.labelWidth, pixel + state.labelWidth];
    if (x) neighbours.push(pixel - 1); if (x + 1 < state.labelWidth) neighbours.push(pixel + 1);
    for (const next of neighbours) if (next >= 0 && next < seen.length && !seen[next] && state.labelPixels[next * 4] === source) { seen[next] = 1; queue[tail++] = next; }
  }
  if (!changes.length) return;
  state.undoStack.push({ pixels: changes });
  if (state.undoStack.length > 50) state.undoStack.shift();
  state.redoStack = [];
  applyHistory({ pixels: changes }, "after");
}

function finishStroke() {
  if (!state.activeStroke) return;
  const changes = [...state.activeStroke.changes.entries()].map(([pixel, values]) => ({ pixel, ...values }));
  state.activeStroke = null;
  if (changes.length) {
    state.undoStack.push({ pixels: changes });
    if (state.undoStack.length > 50) state.undoStack.shift();
    state.redoStack = [];
  }
  updateEditorControls();
}

function applyHistory(action, key) {
  action.pixels.forEach((change) => { state.labelPixels[change.pixel * 4] = change[key]; });
  const palette = key === "before" ? action.paletteBefore : action.paletteAfter;
  const lug = key === "before" ? action.lugBefore : action.lugAfter;
  if (lug) state.project.lug_colour_id = lug;
  if (palette) { state.palette = palette.map((item) => ({ ...item })); renderPalette(); }
  drawPreview();
  updateEditorControls();
}

function undoEdit() {
  const action = state.undoStack.pop();
  if (!action) return;
  state.redoStack.push(action);
  applyHistory(action, "before");
}

function redoEdit() {
  const action = state.redoStack.pop();
  if (!action) return;
  state.undoStack.push(action);
  applyHistory(action, "after");
}

function resetEdits() {
  const changes = [];
  for (let pixel = 0; pixel < state.labelWidth * state.labelHeight; pixel++) {
    const offset = pixel * 4;
    if (state.labelPixels[offset] !== state.originalLabelPixels[offset]) changes.push({ pixel, before: state.labelPixels[offset], after: state.originalLabelPixels[offset] });
  }
  if (!changes.length) return;
  state.undoStack.push({ pixels: changes });
  if (state.undoStack.length > 50) state.undoStack.shift();
  state.redoStack = [];
  applyHistory({ pixels: changes }, "after");
}

canvas.addEventListener("pointerdown", (event) => {
  if (!state.transform) return;
  const point = canvasPoint(event);
  if (state.activeTool === "fill") {
    fillRegion(point);
    return;
  }
  if (state.activeTool !== "lug") {
    state.activeStroke = { changes: new Map(), last: null };
    canvas.setPointerCapture(event.pointerId);
    paintAt(point);
    return;
  }
  const distance = Math.hypot(point.x - state.transform.cx, point.y - state.transform.cy);
  if (distance <= state.transform.outerRadius * 1.25) {
    state.draggingLug = true;
    canvas.setPointerCapture(event.pointerId);
  }
});
canvas.addEventListener("pointermove", (event) => {
  const point = canvasPoint(event);
  state.brushHover = point;
  if (state.activeStroke) {
    paintLine(point);
    return;
  }
  if (!state.draggingLug) {
    drawPreview();
    return;
  }
  state.lugX = (point.x - state.transform.left) / state.transform.width;
  state.lugY = (point.y - state.transform.top) / state.transform.height;
  drawPreview();
});
canvas.addEventListener("pointerup", () => { state.draggingLug = false; finishStroke(); });
canvas.addEventListener("pointercancel", finishStroke);
canvas.addEventListener("pointerleave", () => { if (!state.activeStroke) { state.brushHover = null; drawPreview(); } });

async function exportProject() {
  const button = $("#export-button");
  setBusy(button, true, t("building"));
  setMessage(t("constructing"));
  const payload = {
    palette: state.palette.map(({ id, name, hex }) => ({ id, name, hex })),
    target_height_mm: Number($("#target-height").value),
    artwork_thickness_mm: Number($("#artwork-depth").value),
    backing_thickness_mm: Number($("#backing-depth").value),
    lug_thickness_mm: Number($("#lug-depth").value),
    hole_diameter_mm: Number($("#hole-size").value),
    lug_wall_mm: Number($("#lug-wall").value),
    edge_border_mm: Number($("#edge-border").value),
    lug_x: state.lugX,
    lug_y: state.lugY,
    backing_hex: state.palette.find((item) => item.id === Number($("#lug-colour").value)).hex,
    lug_colour_id: Number($("#lug-colour").value),
  };
  try {
    const result = await exportInBrowser(state.labelPixels, state.labelWidth, state.labelHeight, payload);
    const blob = new Blob([result.file], { type: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "KEYCHAIN_STUDIO.3mf";
    link.click();
    URL.revokeObjectURL(link.href);
    setMessage(t("exportDone", { time: result.summary.elapsed_ms, bodies: result.summary.body_count, triangles: result.summary.triangle_count.toLocaleString(currentLanguage) }), "success");
  } catch (error) {
    setMessage(error.message, "error");
  } finally {
    setBusy(button, false);
  }
}

uploadForm.addEventListener("submit", analyseArtwork);
$("#browse-button").addEventListener("click", (event) => { event.preventDefault(); fileInput.click(); });
$("#replace-image").addEventListener("click", (event) => { event.preventDefault(); fileInput.click(); });
fileInput.addEventListener("change", () => showSelectedFile(fileInput.files[0]));
$("#new-project").addEventListener("click", () => window.location.reload());
$("#export-button").addEventListener("click", exportProject);
["target-height", "artwork-depth", "backing-depth", "lug-depth", "edge-border", "hole-size", "lug-wall", "lug-colour"].forEach((id) => {
  $("#" + id).addEventListener("input", drawPreview);
});
["dragenter", "dragover"].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.add("dragging"); }));
["dragleave", "drop"].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.remove("dragging"); }));
dropZone.addEventListener("drop", (event) => {
  if (event.dataTransfer.files.length) {
    fileInput.files = event.dataTransfer.files;
    showSelectedFile(fileInput.files[0]);
  }
});
window.addEventListener("resize", drawPreview);
$("#language-select").addEventListener("change", (event) => applyLanguage(event.target.value));
document.querySelectorAll("[data-tool]").forEach((button) => button.addEventListener("click", () => {
  state.activeTool = button.dataset.tool;
  setMessage(t(state.activeTool === "remove" ? "removeMode" : state.activeTool === "restore" ? "restoreMode" : state.activeTool === "recolour" ? "recolourMode" : state.activeTool === "fill" ? "fillMode" : "lugMode"));
  updateEditorControls();
  drawPreview();
}));
$("#brush-size").addEventListener("input", (event) => { $("#brush-size-output").textContent = `${event.target.value} px`; drawPreview(); });
$("#recolour-target").addEventListener("change", updateRecolourSwatch);
$("#add-filament")?.addEventListener("click", addFilament);
$("#undo-button").addEventListener("click", undoEdit);
$("#redo-button").addEventListener("click", redoEdit);
$("#reset-edits").addEventListener("click", resetEdits);
window.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  if (event.shiftKey) redoEdit(); else undoEdit();
});
applyLanguage(currentLanguage);
