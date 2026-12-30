// Prepares and reads photos in the browser. Nothing is uploaded: the reader (Tesseract) and the
// HEIC converter are downloaded from our own website the first time someone adds a photo, and
// both do their work in the background.
import { FriendlyError } from '../backend/types';
import { formatOf, LARGEST_FILE } from './files';
import { readDocument, type Line } from './read';
import type { Photo, PhotoReader, Result } from './scan';

export type { Photo, PhotoReader, Result };

export const photosWork: boolean = true;

type Prepared = { picture: Blob; preview: Blob; fingerprint: string; blurry: boolean };
type Tools = {
  prepare: (photo: Blob) => Promise<Prepared>;
  turn: (picture: Blob, degrees: number, longest: number) => Promise<Blob>;
};
type Block = { paragraphs: { lines: { words: { text: string; confidence: number }[] }[] }[] };
type TesseractWorker = {
  recognize: (
    picture: Blob,
    options: { rotateAuto?: boolean },
    output: { text: boolean; blocks: boolean },
  ) => Promise<{ data: { blocks: Block[] | null } }>;
  terminate: () => Promise<unknown>;
};
declare global {
  interface Window {
    autoRadarPhotoTools?: Tools;
    Tesseract?: {
      createWorker: (language: string, engine: number, options: object) => Promise<TesseractWorker>;
    };
    HeicTo?: (options: { blob: Blob; type: string; quality: number }) => Promise<Blob>;
  }
}

const file = (name: string) =>
  new URL(`${process.env.EXPO_BASE_URL ?? ''}/${name}`, window.location.origin).href;

const scripts = new Map<string, Promise<void>>();
function loadScript(name: string) {
  let loading = scripts.get(name);
  if (!loading) {
    loading = new Promise<void>((done, fail) => {
      const script = document.createElement('script');
      script.src = file(name);
      script.onload = () => done();
      script.onerror = () => {
        script.remove();
        scripts.delete(name); // So that trying again really tries again.
        fail(new FriendlyError('The photo reader could not be downloaded. Check your connection and try again.'));
      };
      document.head.append(script);
    });
    scripts.set(name, loading);
  }
  return loading;
}

// ---- Getting photos ready, in the background where the browser can

let tools: Promise<Tools> | null = null;

function startTools(): Promise<Tools> {
  if (typeof OffscreenCanvas === 'undefined') {
    return loadScript('photo-worker.js').then(() => window.autoRadarPhotoTools!);
  }
  const worker = new Worker(file('photo-worker.js'));
  const waiting = new Map<number, { done: (value: never) => void; fail: (why: Error) => void }>();
  let last = 0;
  worker.onmessage = ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.failed) job?.fail(new Error('This picture could not be opened'));
    else job?.done(data.result as never);
  };
  worker.onerror = () => {
    for (const job of waiting.values()) job.fail(new Error('The background worker stopped'));
    waiting.clear();
    worker.terminate();
    tools = null;
  };
  const ask = <T>(action: string, ...input: unknown[]) =>
    new Promise<T>((done, fail) => {
      waiting.set(++last, { done, fail });
      worker.postMessage({ id: last, action, input });
    });
  return Promise.resolve({
    prepare: (photo) => ask('prepare', photo),
    turn: (picture, degrees, longest) => ask('turn', picture, degrees, longest),
  });
}

const getTools = () => (tools ??= startTools());

export async function preparePhoto(photo: Blob): Promise<Photo> {
  if (photo.size > LARGEST_FILE) {
    throw new FriendlyError('This picture is larger than 25 MB. Please choose a smaller one.');
  }
  const format = formatOf(new Uint8Array(await photo.slice(0, 16).arrayBuffer()));
  if (!format) {
    throw new FriendlyError('This is not a photo we can use. Please choose a JPEG, PNG, WebP or HEIC picture.');
  }
  const { prepare } = await getTools();
  let prepared: Prepared;
  try {
    prepared = await prepare(photo).catch(async (problem) => {
      if (format !== 'heic') throw problem;
      await loadScript('photo-tools/heic-to.js');
      return prepare(await window.HeicTo!({ blob: photo, type: 'image/jpeg', quality: 0.92 }));
    });
  } catch (problem) {
    if (problem instanceof FriendlyError) throw problem;
    throw new FriendlyError('We could not open this picture. It may be damaged. Please try another one.');
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await photo.arrayBuffer()));
  return {
    ...prepared,
    id: crypto.randomUUID(),
    hash: Array.from(hash, (byte) => byte.toString(16)).join(' '),
    preview: URL.createObjectURL(prepared.preview),
  };
}

/** Lets go of the memory a photo uses. */
export function releasePhoto(photo: Photo) {
  URL.revokeObjectURL(photo.preview);
}

// ---- Reading

const ENOUGH_WORDS = 8;

/** Words that are clearly words, not marks that happened to look like letters. */
const clearWords = (lines: Line[]) =>
  lines.flat().filter((w) => w.confidence >= 70 && /[A-Za-z0-9]{3,}/.test(w.text)).length;

export async function startReader(): Promise<PhotoReader> {
  await loadScript('photo-tools/tesseract.min.js');
  let report: (done: number) => void = () => {};
  const worker = await window
    .Tesseract!.createWorker('eng', 1, {
      workerPath: file('photo-tools/worker.min.js'),
      corePath: file('photo-tools'),
      langPath: file('photo-tools'),
      workerBlobURL: false,
      logger: ({ status, progress }: { status: string; progress: number }) => {
        if (status === 'recognizing text') report(progress);
      },
      // Without this, a problem would also be thrown outside our reach.
      errorHandler: () => {},
    })
    .catch(() => {
      throw new FriendlyError('The photo reader could not start. Check your connection and try again.');
    });

  async function linesIn(picture: Blob): Promise<Line[]> {
    const { data } = await worker.recognize(picture, { rotateAuto: true }, { text: false, blocks: true });
    return (data.blocks ?? []).flatMap((block) =>
      block.paragraphs.flatMap((p) =>
        p.lines.map((line) => line.words.map(({ text, confidence }) => ({ text, confidence }))),
      ),
    );
  }

  return {
    async read(picture, savedPlates, onProgress) {
      report = (done) => onProgress(done * 0.7);
      let lines = await linesIn(picture);
      if (clearWords(lines) < ENOUGH_WORDS) {
        // Perhaps it is sideways or upside down. A quick look at each way tells which one to read.
        const { turn } = await getTools();
        const best = { degrees: 0, words: clearWords(lines) };
        report = () => {};
        for (const [i, degrees] of [90, 270, 180].entries()) {
          const words = clearWords(await linesIn(await turn(picture, degrees, 1200)));
          onProgress(0.7 + 0.07 * (i + 1));
          if (words > best.words) Object.assign(best, { degrees, words });
        }
        if (best.degrees) lines = await linesIn(await turn(picture, best.degrees, 2400));
      }
      onProgress(1);
      return { ...readDocument(lines, savedPlates), unreadable: clearWords(lines) < 3 };
    },
    close() {
      worker.terminate().catch(() => {});
    },
  };
}

// ---- Choosing photos

/** Phones open their own camera. Computers have no camera app to open, so we show a small window. */
export const canUseCameraWindow = () =>
  !!navigator.mediaDevices?.getUserMedia && !window.matchMedia('(any-pointer: coarse)').matches;

/** Opens the phone's own camera or photo picker. Must be called directly from a press. */
export function choosePhotos(from: 'camera' | 'gallery', onChosen: (files: Blob[]) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  if (from === 'camera') {
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment');
  } else {
    input.accept = 'image/jpeg,image/png,image/webp,image/heic,image/heif';
    input.multiple = true;
  }
  input.style.display = 'none';
  input.addEventListener('change', () => {
    onChosen([...(input.files ?? [])]);
    input.remove();
  });
  input.addEventListener('cancel', () => input.remove());
  document.body.append(input); // Some iPhones ignore an input that is not on the page.
  input.click();
}
