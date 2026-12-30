// Someone can keep the website open for days. When a newer version is online, this opens it.
const appFile = (page: Document) =>
  page.querySelector('script[src*="/_expo/"]')?.getAttribute('src') ?? null;

export async function openNewerVersion() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const mine = appFile(document);
  if (!link || !mine) return;
  const response = await fetch(new URL('./', link.href), {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return;
  const latest = appFile(new DOMParser().parseFromString(await response.text(), 'text/html'));
  if (latest && latest !== mine) window.location.reload();
}
