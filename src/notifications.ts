// Notifications on this device. The iPhone and Android app versions do not have them yet, only the
// website does (notifications.web.ts).
import type { PushDevice } from './backend/types';

/**
 * unavailable: this browser cannot do it. add-to-home: an iPhone or iPad allows it only from the
 * home screen. blocked: the person said no, and only the device's settings can change that.
 */
export type NotificationStatus = 'unavailable' | 'add-to-home' | 'blocked' | 'off' | 'on';

export async function notificationStatus(): Promise<NotificationStatus> {
  return 'unavailable';
}

export async function currentDevice(): Promise<PushDevice | null> {
  return null;
}

/** Returns null when the person does not allow it. */
export async function turnOnDevice(_getKey: () => Promise<string>): Promise<PushDevice | null> {
  return null;
}

export async function turnOffDevice() {}

/** Calls back when someone taps a notification while the app is already open. */
export function onNotificationOpened(_callback: () => void) {
  return () => {};
}
