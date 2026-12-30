// Gets a photo ready for reading, away from the page so that the page never freezes. Photos stay
// on this device: nothing here sends anything anywhere.
// Older iPhones cannot do this in the background. There, the page loads this same file itself.
(() => {
  const LONGEST = 2400;
  const SHORTEST = 1600; // Small print reads better when it is enlarged a little.
  const TOO_BLURRY = 60;

  function makeCanvas(width, height) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
    return Object.assign(document.createElement('canvas'), { width, height });
  }

  const contextOf = (canvas) => canvas.getContext('2d', { willReadFrequently: true });

  function toBlob(canvas, type, quality) {
    if (canvas.convertToBlob) return canvas.convertToBlob({ type, quality });
    return new Promise((done, fail) =>
      canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('No picture'))), type, quality),
    );
  }

  function draw(picture, width, height) {
    const canvas = makeCanvas(width, height);
    const context = contextOf(canvas);
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#ffffff'; // Behind see-through pictures.
    context.fillRect(0, 0, width, height);
    context.drawImage(picture, 0, 0, width, height);
    return canvas;
  }

  /** One brightness value (0 to 255) for each dot. */
  function grayOf(canvas) {
    const { data } = contextOf(canvas).getImageData(0, 0, canvas.width, canvas.height);
    const gray = new Uint8ClampedArray(canvas.width * canvas.height);
    for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
      gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }
    return gray;
  }

  /** 256 yes-or-no answers to "is this spot brighter than the next one?", to spot duplicates. */
  function fingerprint(picture) {
    const gray = grayOf(draw(picture, 17, 16));
    let hex = '';
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x += 4) {
        let four = 0;
        for (let k = 0; k < 4; k++) {
          four = four * 2 + (gray[y * 17 + x + k] > gray[y * 17 + x + k + 1] ? 1 : 0);
        }
        hex += four.toString(16);
      }
    }
    return hex;
  }

  /** How strong the sharpest edges are. Blurry photos have none. */
  function sharpness(gray, width, height) {
    const counts = new Uint32Array(1021);
    let total = 0;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        const edge = Math.abs(4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width]);
        counts[edge]++;
        total++;
      }
    }
    for (let edge = 1020, seen = 0; edge > 0; edge--) {
      seen += counts[edge];
      if (seen > total * 0.005) return edge;
    }
    return 0;
  }

  /** Stretches the brightness from the darkest to the lightest parts, then sharpens the edges. */
  function enhance(gray, width, height) {
    const counts = new Uint32Array(256);
    for (const value of gray) counts[value]++;
    const at = (share) => {
      let seen = 0;
      for (let value = 0; value < 256; value++) {
        seen += counts[value];
        if (seen >= gray.length * share) return value;
      }
      return 255;
    };
    const dark = at(0.01);
    const range = Math.max(40, at(0.95) - dark);
    const flat = gray.map((value) => ((value - dark) * 255) / range);
    const sharp = new Uint8ClampedArray(flat);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        const around = (flat[i - 1] + flat[i + 1] + flat[i - width] + flat[i + width]) / 4;
        sharp[i] = flat[i] + 0.7 * (flat[i] - around);
      }
    }
    return sharp;
  }

  function grayToCanvas(gray, width, height) {
    const canvas = makeCanvas(width, height);
    const context = contextOf(canvas);
    const image = context.createImageData(width, height);
    for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = gray[j];
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  // Phones save which way up they were held. This turns the picture to match.
  const open = (blob) =>
    createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(blob));

  async function prepare(blob) {
    const picture = await open(blob);
    try {
      const long = Math.max(picture.width, picture.height);
      const size = (longest) => {
        const scale = longest / long;
        return [Math.max(1, Math.round(picture.width * scale)), Math.max(1, Math.round(picture.height * scale))];
      };
      const [width, height] = size(
        long > LONGEST ? LONGEST : long < SHORTEST ? Math.min(SHORTEST, long * 2) : long,
      );
      const gray = grayOf(draw(picture, width, height));
      const [checkWidth, checkHeight] = size(Math.min(long, 1000));
      const blurry =
        sharpness(grayOf(draw(picture, checkWidth, checkHeight)), checkWidth, checkHeight) < TOO_BLURRY;
      return {
        picture: await toBlob(grayToCanvas(enhance(gray, width, height), width, height), 'image/png'),
        preview: await toBlob(draw(picture, ...size(Math.min(long, 480))), 'image/jpeg', 0.8),
        fingerprint: fingerprint(picture),
        blurry,
      };
    } finally {
      picture.close();
    }
  }

  /** Turns a picture by 90, 180 or 270 degrees, and can make it smaller for a quick look. */
  async function turn(blob, degrees, longest) {
    const picture = await open(blob);
    try {
      const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
      const width = Math.round(picture.width * scale);
      const height = Math.round(picture.height * scale);
      const sideways = degrees % 180 !== 0;
      const canvas = makeCanvas(sideways ? height : width, sideways ? width : height);
      const context = contextOf(canvas);
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((degrees * Math.PI) / 180);
      context.drawImage(picture, -width / 2, -height / 2, width, height);
      return await toBlob(canvas, 'image/png');
    } finally {
      picture.close();
    }
  }

  const tools = { prepare, turn };
  if (typeof document !== 'undefined') {
    window.autoRadarPhotoTools = tools;
    return;
  }
  self.onmessage = async ({ data: { id, action, input } }) => {
    try {
      self.postMessage({ id, result: await tools[action](...input) });
    } catch {
      self.postMessage({ id, failed: true });
    }
  };
})();
