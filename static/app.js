const state = {
  project: null,
  palette: [],
  labelPixels: null,
  labelWidth: 0,
  labelHeight: 0,
  lugX: 0.22,
  lugY: 0.04,
  draggingLug: false,
  transform: null,
};

const $ = (selector) => document.querySelector(selector);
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
const browserPrototype = new URLSearchParams(window.location.search).get("engine") === "browser";
const browserBuild = "vector-4";

if (browserPrototype) {
  $(".status-pill").lastChild.textContent = ` Browser engine prototype · ${browserBuild}`;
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
    alert("Please choose a PNG, JPEG, or WebP image.");
    fileInput.value = "";
    return;
  }
  if (state.uploadPreviewUrl) URL.revokeObjectURL(state.uploadPreviewUrl);
  state.uploadPreviewUrl = URL.createObjectURL(file);
  uploadPreviewImage.src = state.uploadPreviewUrl;
  $("#upload-filename").textContent = file.name;
  $("#upload-file-meta").textContent = `${readableFileSize(file.size)} · Ready to analyse`;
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
    const worker = new Worker("/browser-engine.worker.js", { type: "module" });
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
  const exporter = await import(`/browser-export.worker.js?v=${browserBuild}`);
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
  updateDimensionSummary();
}

function renderPalette() {
  const list = $("#palette-list");
  const lugSelect = $("#lug-colour");
  list.replaceChildren();
  lugSelect.replaceChildren();
  state.palette.forEach((item) => {
    const row = document.createElement("div");
    row.className = "palette-item";
    row.innerHTML = `<input type="color" value="${item.hex}" aria-label="${item.name}"><div class="palette-name"><strong>${item.name}</strong><small>${item.hex}</small></div><span class="palette-area">${item.area_percent}%</span>`;
    const input = row.querySelector("input");
    input.addEventListener("input", () => {
      item.hex = input.value.toUpperCase();
      row.querySelector("small").textContent = item.hex;
      drawPreview();
    });
    list.append(row);
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = `${item.name} · ${item.hex}`;
    lugSelect.append(option);
  });
  lugSelect.value = String(state.project.lug_colour_id);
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
  setBusy(button, true, "Analysing…");
  try {
    let result;
    if (browserPrototype) {
      result = await analyseInBrowser(fileInput.files[0], Number($("#colour-count").value));
      state.labelPixels = result.labels;
      state.labelWidth = result.width_px;
      state.labelHeight = result.height_px;
    } else {
      const data = new FormData();
      data.append("file", fileInput.files[0]);
      data.append("colour_count", $("#colour-count").value);
      const response = await fetch("/api/analyse", { method: "POST", body: data });
      result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Analysis failed");
      await loadLabelPixels(result.labels_url);
    }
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

canvas.addEventListener("pointerdown", (event) => {
  if (!state.transform) return;
  const point = canvasPoint(event);
  const distance = Math.hypot(point.x - state.transform.cx, point.y - state.transform.cy);
  if (distance <= state.transform.outerRadius * 1.25) {
    state.draggingLug = true;
    canvas.setPointerCapture(event.pointerId);
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (!state.draggingLug) return;
  const point = canvasPoint(event);
  state.lugX = (point.x - state.transform.left) / state.transform.width;
  state.lugY = (point.y - state.transform.top) / state.transform.height;
  drawPreview();
});
canvas.addEventListener("pointerup", () => { state.draggingLug = false; });

async function exportProject() {
  const button = $("#export-button");
  setBusy(button, true, "Building geometry…");
  setMessage("Constructing shared boundaries and validating meshes…");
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
    if (browserPrototype) {
      const result = await exportInBrowser(state.labelPixels, state.labelWidth, state.labelHeight, payload);
      const blob = new Blob([result.file], { type: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "KEYCHAIN_BROWSER_PROTOTYPE.3mf";
      link.click();
      URL.revokeObjectURL(link.href);
      setMessage(`Browser export downloaded in ${result.summary.elapsed_ms} ms: ${result.summary.body_count} bodies, ${result.summary.triangle_count.toLocaleString()} triangles. Prototype output requires slicer inspection.`, "success");
      return;
    }
    const response = await fetch(`/api/projects/${state.project.project_id}/export`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Export failed");
    }
    const blob = await response.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "keychain_export.zip";
    link.click();
    URL.revokeObjectURL(link.href);
    setMessage("Export passed validation and downloaded successfully.", "success");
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
