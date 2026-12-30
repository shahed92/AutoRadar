// Reading photos works in the website version. On the iPhone and Android app versions, people
// enter the details themselves for now, because this photo reader needs a browser.
import type { Reading } from './read';

export type Photo = {
  id: string;
  /** Address of a small copy to show. */
  preview: string;
  /** The version made ready for reading. Dropped as soon as it has been read. */
  picture: Blob | null;
  fingerprint: string;
  /** The same for the very same file, and different for any other. */
  hash: string;
  blurry: boolean;
};

export type Result = Reading & {
  /** Hardly any words could be found. */
  unreadable: boolean;
};

export type PhotoReader = {
  read: (picture: Blob, savedPlates: string[], onProgress: (done: number) => void) => Promise<Result>;
  close: () => void;
};

export const photosWork: boolean = false;

export async function preparePhoto(_file: Blob): Promise<Photo> {
  throw new Error('Not available here');
}

export function releasePhoto(_photo: Photo) {}

export async function startReader(): Promise<PhotoReader> {
  throw new Error('Not available here');
}

export const canUseCameraWindow = () => false;

export function choosePhotos(_from: 'camera' | 'gallery', _onChosen: (files: Blob[]) => void) {}
