// The robot check on phones. Cloudflare's check needs a web page, so it runs in a small one here.
// See robot-check.web.tsx for what it does.
import { useState } from 'react';
import { WebView } from 'react-native-webview';

import { useTheme } from '../theme';
import { ErrorText } from './ui';

export const robotKey = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
// Cloudflare only answers for addresses we have listed there.
const SITE = 'https://shahed92.github.io';

const page = (theme: string) => `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<body style="margin:0;background:transparent"><div id="check"></div>
<script>
  const tell = (type, answer) => window.ReactNativeWebView.postMessage(JSON.stringify({ type, answer }));
  function start() {
    turnstile.render('#check', {
      sitekey: ${JSON.stringify(robotKey)}, theme: '${theme}', size: 'flexible',
      callback: (answer) => tell('answer', answer),
      'expired-callback': () => tell('answer', ''),
      'error-callback': () => tell('failed'),
    });
  }
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=start"
  onerror="tell('failed')"></script>`;

/** Calls back with the answer, or an empty text when there is none. An answer works only once. */
export function RobotCheck({ onAnswer }: { onAnswer: (answer: string) => void }) {
  const { name } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <WebView
        source={{ html: page(name), baseUrl: SITE }}
        style={{ height: 70, backgroundColor: 'transparent' }}
        scrollEnabled={false}
        onMessage={(event) => {
          const { type, answer } = JSON.parse(event.nativeEvent.data);
          setFailed(type === 'failed');
          if (type === 'answer') onAnswer(answer);
        }}
      />
      {failed ? (
        <ErrorText>The robot check could not load. Check your connection and try again.</ErrorText>
      ) : null}
    </>
  );
}
