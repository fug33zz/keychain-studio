const MAX_SIDE = 900;
const MAX_PIXELS = 25_000_000;

function median(values) {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)];
}

function cleanMask(mask, width) {
  const seen = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  const groups = [];
  let largest = 0;
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let head = 0, tail = 0;
    const group = [];
    seen[start] = 1;
    queue[tail++] = start;
    while (head < tail) {
      const index = queue[head++];
      group.push(index);
      const x = index % width;
      const next = [index - width, index + width];
      if (x) next.push(index - 1);
      if (x + 1 < width) next.push(index + 1);
      for (const item of next) if (item >= 0 && item < mask.length && mask[item] && !seen[item]) {
        seen[item] = 1;
        queue[tail++] = item;
      }
    }
    largest = Math.max(largest, group.length);
    groups.push(group);
  }
  const output = new Uint8Array(mask.length);
  const minimum = Math.max(20, Math.floor(largest * 0.0005));
  for (const group of groups) if (group.length >= minimum) for (const index of group) output[index] = 1;
  return output;
}

function isolateArtwork(mask, width, height) {
  const seen = new Uint8Array(mask.length), queue = new Int32Array(mask.length), groups = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let head = 0, tail = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
    const pixels = [];
    seen[start] = 1; queue[tail++] = start;
    while (head < tail) {
      const index = queue[head++], x = index % width, y = Math.floor(index / width);
      pixels.push(index); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      const neighbours = [index - width, index + width];
      if (x) neighbours.push(index - 1); if (x + 1 < width) neighbours.push(index + 1);
      for (const next of neighbours) if (next >= 0 && next < mask.length && mask[next] && !seen[next]) { seen[next] = 1; queue[tail++] = next; }
    }
    groups.push({ pixels, x0, x1, y0, y1 });
  }
  if (!groups.length) return mask;
  const primary = groups.reduce((largest, group) => group.pixels.length > largest.pixels.length ? group : largest);
  const margin = Math.max(primary.x1 - primary.x0, primary.y1 - primary.y0) * 0.12;
  const output = new Uint8Array(mask.length);
  for (const group of groups) {
    const nearby = group.x1 >= primary.x0 - margin && group.x0 <= primary.x1 + margin && group.y1 >= primary.y0 - margin && group.y0 <= primary.y1 + margin;
    const detail = group.pixels.length >= 8 && group.pixels.length <= primary.pixels.length * 0.2;
    if (group === primary || (nearby && detail)) for (const pixel of group.pixels) output[pixel] = 1;
  }
  return output;
}

function fillEnclosedBackground(mask, width, height) {
  const exterior = new Uint8Array(mask.length), queue = new Int32Array(mask.length);
  let head = 0, tail = 0;
  const add = (index) => { if (!mask[index] && !exterior[index]) { exterior[index] = 1; queue[tail++] = index; } };
  for (let x = 0; x < width; x++) { add(x); add((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { add(y * width); add(y * width + width - 1); }
  while (head < tail) {
    const index = queue[head++], x = index % width;
    if (x) add(index - 1); if (x + 1 < width) add(index + 1);
    if (index >= width) add(index - width); if (index + width < mask.length) add(index + width);
  }
  const output = new Uint8Array(mask.length);
  for (let pixel = 0; pixel < mask.length; pixel++) output[pixel] = mask[pixel] || !exterior[pixel] ? 1 : 0;
  return output;
}

function foregroundMask(rgba, width, height) {
  const mask = new Uint8Array(width * height);
  let transparent = false;
  for (let index = 3; index < rgba.length; index += 4) if (rgba[index] < 250) { transparent = true; break; }
  if (transparent) {
    for (let pixel = 0; pixel < mask.length; pixel++) mask[pixel] = rgba[pixel * 4 + 3] > 16 ? 1 : 0;
    return cleanMask(mask, width);
  }
  const channels = [[], [], []];
  const corner = Math.min(12, width, height);
  const sample = (x, y) => {
    const offset = (y * width + x) * 4;
    for (let channel = 0; channel < 3; channel++) channels[channel].push(rgba[offset + channel]);
  };
  for (let y = 0; y < corner; y++) for (let x = 0; x < corner; x++) {
    sample(x, y); sample(width - 1 - x, y); sample(x, height - 1 - y); sample(width - 1 - x, height - 1 - y);
  }
  const background = channels.map(median);
  const candidate = new Uint8Array(mask.length);
  for (let pixel = 0; pixel < mask.length; pixel++) {
    const offset = pixel * 4;
    candidate[pixel] = Math.hypot(rgba[offset] - background[0], rgba[offset + 1] - background[1], rgba[offset + 2] - background[2]) < 38 ? 1 : 0;
  }
  for (let pixel = 0; pixel < mask.length; pixel++) mask[pixel] = candidate[pixel] ? 0 : 1;
  return fillEnclosedBackground(isolateArtwork(mask, width, height), width, height);
}

function crop(rgba, mask, width, height) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let pixel = 0; pixel < mask.length; pixel++) if (mask[pixel]) {
    const x = pixel % width, y = Math.floor(pixel / width);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (x1 < 0) throw new Error("No foreground artwork could be separated from the background");
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(width - 1, x1 + 4); y1 = Math.min(height - 1, y1 + 4);
  const outWidth = x1 - x0 + 1, outHeight = y1 - y0 + 1;
  const outRgba = new Uint8ClampedArray(outWidth * outHeight * 4), outMask = new Uint8Array(outWidth * outHeight);
  for (let y = 0; y < outHeight; y++) for (let x = 0; x < outWidth; x++) {
    const source = (y + y0) * width + x + x0, target = y * outWidth + x;
    outMask[target] = mask[source];
    outRgba.set(rgba.subarray(source * 4, source * 4 + 4), target * 4);
  }
  return { rgba: outRgba, mask: outMask, width: outWidth, height: outHeight };
}

const distance = (pixel, centre) => (pixel[0] - centre[0]) ** 2 + (pixel[1] - centre[1]) ** 2 + (pixel[2] - centre[2]) ** 2;

function quantize(rgba, mask, colourCount) {
  const pixels = [];
  for (let pixel = 0; pixel < mask.length; pixel++) if (mask[pixel]) pixels.push([rgba[pixel * 4], rgba[pixel * 4 + 1], rgba[pixel * 4 + 2]]);
  if (pixels.length < colourCount) throw new Error("The foreground contains too few pixels for that palette");
  const stride = Math.max(1, Math.floor(pixels.length / 40000));
  const sample = pixels.filter((_, index) => index % stride === 0);
  const centres = [sample[0].slice()];
  while (centres.length < colourCount) {
    let bestPixel = sample[0], bestDistance = -1;
    for (const pixel of sample) {
      const nearest = Math.min(...centres.map((centre) => distance(pixel, centre)));
      if (nearest > bestDistance) { bestDistance = nearest; bestPixel = pixel; }
    }
    centres.push(bestPixel.slice());
  }
  for (let iteration = 0; iteration < 30; iteration++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const pixel of sample) {
      let selected = 0, best = Infinity;
      centres.forEach((centre, index) => { const value = distance(pixel, centre); if (value < best) { best = value; selected = index; } });
      for (let channel = 0; channel < 3; channel++) sums[selected][channel] += pixel[channel];
      sums[selected][3]++;
    }
    let movement = 0;
    sums.forEach((sum, index) => { if (sum[3]) { const next = sum.slice(0, 3).map((value) => value / sum[3]); movement += distance(next, centres[index]); centres[index] = next; } });
    if (movement < 0.25) break;
  }
  const raw = new Uint8Array(mask.length), counts = new Uint32Array(colourCount);
  for (let pixel = 0; pixel < mask.length; pixel++) if (mask[pixel]) {
    const colour = [rgba[pixel * 4], rgba[pixel * 4 + 1], rgba[pixel * 4 + 2]];
    let selected = 0, best = Infinity;
    centres.forEach((centre, index) => { const value = distance(colour, centre); if (value < best) { best = value; selected = index; } });
    raw[pixel] = selected + 1; counts[selected]++;
  }
  const order = [...counts.keys()].sort((a, b) => counts[b] - counts[a]), remap = new Uint8Array(colourCount);
  order.forEach((oldId, index) => { remap[oldId] = index + 1; });
  const labels = new Uint8ClampedArray(mask.length * 4);
  for (let pixel = 0; pixel < mask.length; pixel++) { labels[pixel * 4] = raw[pixel] ? remap[raw[pixel] - 1] : 0; labels[pixel * 4 + 3] = 255; }
  const hex = (centre) => `#${centre.map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  const palette = order.map((oldId, index) => ({ id: index + 1, name: `Colour ${index + 1}`, hex: hex(centres[oldId]), area_percent: Math.round(counts[oldId] / pixels.length * 10000) / 100 }));
  return { labels, palette };
}

async function analyse(file, colourCount) {
  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > MAX_PIXELS) throw new Error("Image dimensions exceed the 25,000,000-pixel safety limit");
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale)), height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = new OffscreenCanvas(width, height), context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, width, height); bitmap.close();
  const rgba = context.getImageData(0, 0, width, height).data;
  const cropped = crop(rgba, foregroundMask(rgba, width, height), width, height);
  const result = quantize(cropped.rgba, cropped.mask, colourCount);
  const darkest = result.palette.reduce((best, item) => {
    const value = parseInt(item.hex.slice(1), 16), sum = (value >> 16 & 255) + (value >> 8 & 255) + (value & 255);
    return !best || sum < best.sum ? { id: item.id, sum } : best;
  }, null);
  return { width_px: cropped.width, height_px: cropped.height, palette: result.palette, lug_colour_id: darkest.id, labels: result.labels };
}

self.addEventListener("message", async (event) => {
  try {
    const result = await analyse(event.data.file, event.data.colourCount);
    self.postMessage({ ok: true, result }, [result.labels.buffer]);
  } catch (error) {
    self.postMessage({ ok: false, error: error.message || "Browser analysis failed" });
  }
});
