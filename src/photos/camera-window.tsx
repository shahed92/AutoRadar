// Only computers need this window. See camera-window.web.tsx.
export function CameraWindow(_: { onPhoto: (photo: Blob) => void; onDone: () => void }) {
  return null;
}
