// Puts the free tools that read photos next to the website, so they come from our own address and
// photos are read on the person's device. They are only downloaded when someone adds a photo.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';

const files = [
  'tesseract.js/dist/tesseract.min.js',
  'tesseract.js/dist/worker.min.js',
  // The reader picks the fastest of these three that the browser can run.
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  // Opens iPhone HEIC photos in browsers that cannot.
  'heic-to/dist/iife/heic-to.js',
];

rmSync('public/photo-tools', { recursive: true, force: true });
mkdirSync('public/photo-tools', { recursive: true });
for (const file of files) {
  copyFileSync(`node_modules/${file}`, `public/photo-tools/${file.split('/').pop()}`);
}
