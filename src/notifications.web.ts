// Notifications in a browser, or in the website saved to a phone's home screen.
import type { PushDevice } from './backend/types';
import type { NotificationStatus } from './notifications';

export type { NotificationStatus };

const supported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** The site's own folder, found from the link that every published page has. */
function siteFile(name: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  return link && new URL(name, link.href).href;
}

async function subscription() {
  const folder = siteFile('./');
  if (!supported() || !folder) return null;
  const worker = await navigator.serviceWorker.getRegistration(folder);
  return (await worker?.pushManager.getSubscription()) ?? null;
}

function describe(found: PushSubscription): PushDevice {
  const { endpoint, keys } = found.toJSON();
  return { endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth };
}

export async function notificationStatus(): Promise<NotificationStatus> {
  if (!siteFile('./')) return 'unavailable';
  if (!supported()) {
    // iPads say they are Macs, but Macs have no touch screen.
    const apple =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple ? 'add-to-home' : 'unavailable';
  }
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && (await subscription()) ? 'on' : 'off';
}

export async function currentDevice() {
  const found = await subscription();
  return found && describe(found);
}

function whenActive(worker: ServiceWorkerRegistration) {
  const starting = worker.installing ?? worker.waiting;
  if (worker.active || !starting) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    starting.addEventListener('statechange', () => {
      if (starting.state === 'activated') resolve();
      if (starting.state === 'redundant') reject(new Error('The background worker did not start'));
    });
  });
}

function toBytes(key: string) {
  const text = atob(key.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

export async function turnOnDevice(getKey: () => Promise<string>) {
  // This must come first: iPhones only show the question straight after a tap.
  if ((await Notification.requestPermission()) !== 'granted') return null;
  const worker = await navigator.serviceWorker.register(siteFile('sw.js')!);
  const [key] = await Promise.all([getKey(), whenActive(worker)]);
  const options = { userVisibleOnly: true, applicationServerKey: toBytes(key) };
  try {
    return describe(await worker.pushManager.subscribe(options));
  } catch (problem) {
    // An old sign-up made with another key is in the way, so replace it.
    const old = await worker.pushManager.getSubscription();
    if (!old) throw problem;
    await old.unsubscribe();
    return describe(await worker.pushManager.subscribe(options));
  }
}

export async function turnOffDevice() {
  await (await subscription())?.unsubscribe();
}

export function onNotificationOpened(callback: () => void) {
  if (!siteFile('./') || !supported()) return () => {};
  const listen = (event: MessageEvent) => {
    if (event.data === 'notification-opened') callback();
  };
  navigator.serviceWorker.addEventListener('message', listen);
  return () => navigator.serviceWorker.removeEventListener('message', listen);
}
