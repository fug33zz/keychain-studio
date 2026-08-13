import Module from "manifold-3d";

const wasm = await Module();
wasm.setup();
const { CrossSection } = wasm;
const encoder = new TextEncoder();

function downsample(labels, width, height, limit = 240) {
  const scale = Math.min(1, limit / Math.max(width, height));
  const outWidth = Math.max(1, Math.round(width * scale));
  const outHeight = Math.max(1, Math.round(height * scale));
  const output = new Uint8Array(outWidth * outHeight);
  for (let y = 0; y < outHeight; y++) for (let x = 0; x < outWidth; x++) {
    const sourceX = Math.min(width - 1, Math.floor((x + 0.5) / scale));
    const sourceY = Math.min(height - 1, Math.floor((y + 0.5) / scale));
    output[y * outWidth + x] = labels[(sourceY * width + sourceX) * 4];
  }
  return { labels: output, width: outWidth, height: outHeight };
}

function distanceTransform(labels, width, height) {
  const distance = new Float32Array(labels.length);
  distance.fill(1e6);
  for (let index = 0; index < labels.length; index++) if (!labels[index]) distance[index] = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x;
    if (x) distance[index] = Math.min(distance[index], distance[index - 1] + 1);
    if (y) distance[index] = Math.min(distance[index], distance[index - width] + 1);
    if (x && y) distance[index] = Math.min(distance[index], distance[index - width - 1] + 1.4142);
    if (x + 1 < width && y) distance[index] = Math.min(distance[index], distance[index - width + 1] + 1.4142);
  }
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
    const index = y * width + x;
    if (x + 1 < width) distance[index] = Math.min(distance[index], distance[index + 1] + 1);
    if (y + 1 < height) distance[index] = Math.min(distance[index], distance[index + width] + 1);
    if (x + 1 < width && y + 1 < height) distance[index] = Math.min(distance[index], distance[index + width + 1] + 1.4142);
    if (x && y + 1 < height) distance[index] = Math.min(distance[index], distance[index + width - 1] + 1.4142);
  }
  return distance;
}

function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const length2 = dx * dx + dy * dy;
  const t = length2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function buildCoverage(source, settings) {
  const mmPerPixel = settings.target_height_mm / source.height;
  const outerRadius = settings.hole_diameter_mm / 2 + settings.lug_wall_mm;
  const padding = Math.ceil(outerRadius / mmPerPixel) + 4;
  const width = source.width + padding * 2, height = source.height + padding * 2;
  const labels = new Uint8Array(width * height);
  const distances = distanceTransform(source.labels, source.width, source.height);
  const rimPixels = settings.edge_border_mm / mmPerPixel;
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const sourceIndex = y * source.width + x;
    let label = source.labels[sourceIndex];
    if (label && distances[sourceIndex] <= rimPixels) label = settings.lug_colour_id;
    labels[(y + padding) * width + x + padding] = label;
  }
  const cx = settings.lug_x * source.width + padding;
  const cy = settings.lug_y * source.height + padding;
  const outerPixels = outerRadius / mmPerPixel;
  const holePixels = settings.hole_diameter_mm / 2 / mmPerPixel;
  let nearestX = cx, nearestY = cy, nearestDistance = Infinity;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (labels[y * width + x]) {
    const value = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (value < nearestDistance) { nearestDistance = value; nearestX = x + 0.5; nearestY = y + 0.5; }
  }
  const bridgeRadius = Math.max(3.4, outerRadius * 0.62) / mmPerPixel;
  const backing = new Uint8Array(labels.length), boss = new Uint8Array(labels.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x, px = x + 0.5, py = y + 0.5;
    const radial = Math.hypot(px - cx, py - cy);
    const inBoss = radial <= outerPixels;
    const inBridge = pointSegmentDistance(px, py, cx, cy, nearestX, nearestY) <= bridgeRadius;
    const inHole = radial < holePixels;
    if ((labels[index] || inBoss || inBridge) && !inHole) backing[index] = 1;
    if (inBoss && !inHole) boss[index] = 1;
    if (!labels[index] && (inBoss || inBridge) && !inHole) labels[index] = settings.lug_colour_id;
    if (inHole) labels[index] = 0;
  }
  return { labels, backing, boss, width, height, mmPerPixel };
}

export function meshGrid(grid, width, height, mm, z0, z1) {
  const vertices = [], triangles = [], vertexIds = new Map();
  // Diagonally touching raster islands must not share a vertex ID. Slicers
  // treat that point contact as non-manifold even though every face is closed.
  const components = new Uint32Array(grid.length);
  const queue = new Int32Array(grid.length);
  let componentCount = 0;
  for (let start = 0; start < grid.length; start++) {
    if (!grid[start] || components[start]) continue;
    componentCount++;
    let head = 0, tail = 0;
    components[start] = componentCount;
    queue[tail++] = start;
    while (head < tail) {
      const index = queue[head++], x = index % width;
      const neighbours = [index - width, index + width];
      if (x) neighbours.push(index - 1);
      if (x + 1 < width) neighbours.push(index + 1);
      for (const next of neighbours) if (next >= 0 && next < grid.length && grid[next] && !components[next]) {
        components[next] = componentCount;
        queue[tail++] = next;
      }
    }
  }
  const vertex = (component, x, y, z) => {
    const key = `${component}:${x},${y},${z}`;
    if (!vertexIds.has(key)) { vertexIds.set(key, vertices.length); vertices.push([x * mm, (height - y) * mm, z]); }
    return vertexIds.get(key);
  };
  const quad = (a, b, c, d) => { triangles.push([a, b, c], [a, c, d]); };
  const filled = (x, y) => x >= 0 && y >= 0 && x < width && y < height && grid[y * width + x];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (filled(x, y)) {
    const component = components[y * width + x];
    const b00 = vertex(component, x, y, z0), b10 = vertex(component, x + 1, y, z0), b11 = vertex(component, x + 1, y + 1, z0), b01 = vertex(component, x, y + 1, z0);
    const t00 = vertex(component, x, y, z1), t10 = vertex(component, x + 1, y, z1), t11 = vertex(component, x + 1, y + 1, z1), t01 = vertex(component, x, y + 1, z1);
    quad(b00, b01, b11, b10);
    quad(t00, t10, t11, t01);
    if (!filled(x, y - 1)) quad(b00, b10, t10, t00);
    if (!filled(x + 1, y)) quad(b10, b11, t11, t10);
    if (!filled(x, y + 1)) quad(b11, b01, t01, t11);
    if (!filled(x - 1, y)) quad(b01, b00, t00, t01);
  }
  if (!triangles.length) throw new Error("A generated colour region is empty");
  return { vertices, triangles, componentCount };
}

function xmlEscape(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function modelXml(objects, palette) {
  const materials = palette.map((item, index) => `<base name="${xmlEscape(item.name)}" displaycolor="${item.hex.toUpperCase()}FF"/>`).join("");
  const resources = objects.map((object, index) => {
    const vertices = object.mesh.vertices.map((v) => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join("");
    const triangles = object.mesh.triangles.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}" pid="1" p1="${object.material}"/>`).join("");
    return `<object id="${index + 2}" name="${xmlEscape(object.name)}" type="model"><mesh><vertices>${vertices}</vertices><triangles>${triangles}</triangles></mesh></object>`;
  }).join("");
  const build = objects.map((_, index) => `<item objectid="${index + 2}"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">Keychain Studio browser export</metadata><resources><basematerials id="1">${materials}</basematerials>${resources}</resources><build>${build}</build></model>`;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; table[n] = c >>> 0; }
  return table;
})();

function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function u16(view, offset, value) { view.setUint16(offset, value, true); }
function u32(view, offset, value) { view.setUint32(offset, value, true); }

function zip(files) {
  const chunks = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name), data = typeof file.data === "string" ? encoder.encode(file.data) : file.data;
    const crc = crc32(data), local = new Uint8Array(30 + name.length), view = new DataView(local.buffer);
    u32(view, 0, 0x04034B50); u16(view, 4, 20); u16(view, 6, 0x800); u16(view, 8, 0); u32(view, 14, crc); u32(view, 18, data.length); u32(view, 22, data.length); u16(view, 26, name.length); local.set(name, 30);
    chunks.push(local, data);
    const entry = new Uint8Array(46 + name.length), entryView = new DataView(entry.buffer);
    u32(entryView, 0, 0x02014B50); u16(entryView, 4, 20); u16(entryView, 6, 20); u16(entryView, 8, 0x800); u16(entryView, 10, 0); u32(entryView, 16, crc); u32(entryView, 20, data.length); u32(entryView, 24, data.length); u16(entryView, 28, name.length); u32(entryView, 42, offset); entry.set(name, 46); central.push(entry);
    offset += local.length + data.length;
  }
  const centralSize = central.reduce((sum, item) => sum + item.length, 0), end = new Uint8Array(22), endView = new DataView(end.buffer);
  u32(endView, 0, 0x06054B50); u16(endView, 8, files.length); u16(endView, 10, files.length); u32(endView, 12, centralSize); u32(endView, 16, offset);
  const total = chunks.reduce((sum, item) => sum + item.length, 0) + centralSize + end.length, output = new Uint8Array(total);
  let position = 0; for (const item of [...chunks, ...central, end]) { output.set(item, position); position += item.length; }
  return output;
}

function traceLabelContours(labels, width, height, labelId, mmPerPixel) {
  const edges = [];
  const outgoing = new Map();
  const addEdge = (x0, y0, x1, y1, direction) => {
    const edge = { x0, y0, x1, y1, direction, used: false };
    edges.push(edge);
    const key = `${x0},${y0}`;
    if (!outgoing.has(key)) outgoing.set(key, []);
    outgoing.get(key).push(edge);
  };
  const selected = (x, y) => x >= 0 && y >= 0 && x < width && y < height && labels[y * width + x] === labelId;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (selected(x, y)) {
    const top = height - y, bottom = top - 1;
    if (!selected(x, y - 1)) addEdge(x + 1, top, x, top, 2);
    if (!selected(x + 1, y)) addEdge(x + 1, bottom, x + 1, top, 1);
    if (!selected(x, y + 1)) addEdge(x, bottom, x + 1, bottom, 0);
    if (!selected(x - 1, y)) addEdge(x, top, x, bottom, 3);
  }

  const turnPriority = new Map([[1, 0], [0, 1], [3, 2], [2, 3]]);
  const contours = [];
  for (const first of edges) {
    if (first.used) continue;
    const contour = [[first.x0 * mmPerPixel, first.y0 * mmPerPixel]];
    let current = first;
    while (true) {
      current.used = true;
      contour.push([current.x1 * mmPerPixel, current.y1 * mmPerPixel]);
      if (current.x1 === first.x0 && current.y1 === first.y0) break;
      const candidates = (outgoing.get(`${current.x1},${current.y1}`) || []).filter((edge) => !edge.used);
      if (!candidates.length) throw new Error(`Open contour detected in colour ${labelId}`);
      candidates.sort((a, b) => {
        const turnA = (a.direction - current.direction + 4) % 4;
        const turnB = (b.direction - current.direction + 4) % 4;
        return turnPriority.get(turnA) - turnPriority.get(turnB);
      });
      current = candidates[0];
    }
    contour.pop();
    if (contour.length >= 3) contours.push(contour);
  }
  return contours;
}

function meshFromManifold(manifold) {
  const raw = manifold.getMesh();
  const vertices = [];
  for (let index = 0; index < raw.numVert; index++) {
    const offset = index * raw.numProp;
    vertices.push([raw.vertProperties[offset], raw.vertProperties[offset + 1], raw.vertProperties[offset + 2]]);
  }
  const triangles = [];
  for (let index = 0; index < raw.triVerts.length; index += 3) triangles.push([raw.triVerts[index], raw.triVerts[index + 1], raw.triVerts[index + 2]]);
  return { vertices, triangles };
}

function translatedExtrusion(section, height, z0 = 0) {
  const base = section.extrude(height);
  if (!z0) return base;
  const translated = base.translate([0, 0, z0]);
  base.delete();
  return translated;
}

function nearestArtworkPoint(labels, width, height, mmPerPixel, cx, cy) {
  let nearest = [cx, cy], best = Infinity;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (labels[(height - y - 1) * width + x]) {
    const px = (x + 0.5) * mmPerPixel, py = (y + 0.5) * mmPerPixel;
    const distance = (px - cx) ** 2 + (py - cy) ** 2;
    if (distance < best) { best = distance; nearest = [px, py]; }
  }
  return nearest;
}

export function create3mf(labelsRgba, width, height, settings) {
  const labels = new Uint8Array(width * height);
  for (let pixel = 0; pixel < labels.length; pixel++) labels[pixel] = labelsRgba[pixel * 4];
  const usedLabels = new Set(labels);
  const activePalette = settings.palette.filter((item) => usedLabels.has(item.id) || item.id === settings.lug_colour_id);
  const mmPerPixel = settings.target_height_mm / height;
  const rawSections = activePalette.map((item) => new CrossSection(traceLabelContours(labels, width, height, item.id, mmPerPixel)));
  const character = CrossSection.union(rawSections);
  const inset = character.offset(-settings.edge_border_mm, "Round", 2, 72);
  const rim = inset.isEmpty() ? new CrossSection(character.toPolygons()) : character.subtract(inset);
  const coverage = rawSections.map((section) => section.subtract(rim));
  const lugIndex = activePalette.findIndex((item) => item.id === settings.lug_colour_id);
  if (lugIndex < 0) throw new Error("The lug colour is not present in the palette");

  const holeRadius = settings.hole_diameter_mm / 2;
  const outerRadius = holeRadius + settings.lug_wall_mm;
  const cx = settings.lug_x * width * mmPerPixel;
  const cy = (1 - settings.lug_y) * height * mmPerPixel;
  const nearest = nearestArtworkPoint(labels, width, height, mmPerPixel, cx, cy);
  const boss = CrossSection.circle(outerRadius, 96).translate([cx, cy]);
  const hole = CrossSection.circle(holeRadius, 96).translate([cx, cy]);
  const bridgeRadius = Math.max(3.4, outerRadius * 0.62);
  const bridgeStart = CrossSection.circle(bridgeRadius, 64).translate([cx, cy]);
  const bridgeEnd = CrossSection.circle(bridgeRadius, 64).translate(nearest);
  const bridge = CrossSection.hull([bridgeStart, bridgeEnd]);
  const lugShape = CrossSection.union([boss, bridge]);
  const extension = lugShape.subtract(character);
  const rimmedLug = CrossSection.union([coverage[lugIndex], rim, extension]).subtract(hole).simplify(0.12);
  coverage[lugIndex].delete();
  coverage[lugIndex] = rimmedLug;
  for (let index = 0; index < coverage.length; index++) if (index !== lugIndex) {
    const cut = coverage[index].subtract(hole).simplify(0.12);
    coverage[index].delete();
    coverage[index] = cut;
  }
  const printable = CrossSection.union([character, lugShape]).subtract(hole).simplify(0.12);

  const objects = [];
  for (let index = 0; index < activePalette.length; index++) {
    const manifold = translatedExtrusion(coverage[index], settings.artwork_thickness_mm);
    objects.push({ name: `BODY_COLOUR_${String(activePalette[index].id).padStart(2, "0")}`, material: index, mesh: meshFromManifold(manifold) });
    manifold.delete();
  }
  const total = settings.artwork_thickness_mm + settings.backing_thickness_mm;
  const backingManifold = translatedExtrusion(printable, settings.backing_thickness_mm, settings.artwork_thickness_mm);
  objects.push({ name: "BODY_BACKING", material: activePalette.length, mesh: meshFromManifold(backingManifold) });
  backingManifold.delete();
  if (settings.lug_thickness_mm > total) {
    const bossRing = boss.subtract(hole).simplify(0.12);
    const reinforcement = translatedExtrusion(bossRing, settings.lug_thickness_mm - total, total);
    objects.push({ name: "BODY_LUG_REINFORCEMENT", material: activePalette.length, mesh: meshFromManifold(reinforcement) });
    reinforcement.delete();
    bossRing.delete();
  }
  const palette = [...activePalette, { name: "Backing", hex: settings.backing_hex }];
  const model = modelXml(objects, palette);
  const output = zip([
    { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>' },
    { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>' },
    { name: "3D/3dmodel.model", data: model },
  ]);
  const summary = { body_count: objects.length, triangle_count: objects.reduce((sum, item) => sum + item.mesh.triangles.length, 0), contour_vertices: coverage.reduce((sum, section) => sum + section.numVert(), 0) };
  for (const section of [...rawSections, ...coverage, character, inset, rim, boss, hole, bridgeStart, bridgeEnd, bridge, lugShape, extension, printable]) section.delete();
  return { output, summary };
}

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  self.addEventListener("message", (event) => {
    try {
      const result = create3mf(new Uint8ClampedArray(event.data.labels), event.data.width, event.data.height, event.data.settings);
      self.postMessage({ ok: true, file: result.output, summary: result.summary }, [result.output.buffer]);
    } catch (error) {
      self.postMessage({ ok: false, error: error.message || "Browser export failed" });
    }
  });
}
