// A small camera window for computers, which have no camera app that a website can open.
// The browser asks for permission when this opens, and the camera is turned off when it closes.
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, ErrorText } from '../components/ui';
import { themed } from '../theme';

export function CameraWindow({ onPhoto, onDone }: { onPhoto: (photo: Blob) => void; onDone: () => void }) {
  const styles = useStyles();
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState('');
  const [taken, setTaken] = useState(0);

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | null = null;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(async (opened) => {
        stream = opened;
        if (closed || !video.current) return stop();
        video.current.srcObject = opened;
        await video.current.play();
        setReady(true);
      })
      .catch(() => {
        if (closed) return;
        setProblem('We could not use the camera. Allow it for this site in your browser, or choose a picture instead.');
      });
    return () => {
      closed = true;
      stop();
    };
  }, []);

  async function take() {
    const from = video.current!;
    const canvas = document.createElement('canvas');
    canvas.width = from.videoWidth;
    canvas.height = from.videoHeight;
    canvas.getContext('2d')!.drawImage(from, 0, 0);
    const photo = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
    if (!photo) return;
    setTaken((n) => n + 1);
    onPhoto(photo);
  }

  return (
    <View style={styles.box}>
      {problem ? (
        <ErrorText>{problem}</ErrorText>
      ) : (
        <video
          ref={video}
          muted
          playsInline
          aria-label="Camera"
          style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 12, background: '#0a0b0e' }}
        />
      )}
      <View style={styles.actions}>
        {problem ? null : <Button label="Take photo" disabled={!ready} onPress={take} />}
        <Button kind="outline" label={taken > 0 ? 'Done' : 'Close camera'} onPress={onDone} />
      </View>
      {taken > 0 ? (
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {taken === 1 ? '1 photo taken.' : `${taken} photos taken.`} You can take another one.
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: { gap: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  text: { fontSize: 16, lineHeight: 23, color: colors.ink },
}));
