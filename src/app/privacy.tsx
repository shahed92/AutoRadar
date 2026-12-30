// What AutoRadar stores and why. Open to everyone. Update it whenever that changes.
import { Text, View } from 'react-native';

import { robotKey } from '../components/robot-check';
import { Screen } from '../components/ui';
import { themed } from '../theme';

const sections: { title: string; points: string[] }[] = [
  {
    title: 'What we store, and why',
    points: [
      'Your email address, so you can sign in and get reminders.',
      'If you sign in with Google, the name and picture address Google sends with your email. We use the name only to show your initials, and we do not use the picture.',
      'The plate, state and optional nickname of each vehicle you add, so we know what to check.',
      'The tickets New York City lists for those plates, when you saw them and when we emailed or notified you, so you get each reminder once.',
      'The registration, insurance and inspection dates you save, with the insurance company, the last 4 characters of the policy or sticker number, and the make, model, year and last 4 characters of the VIN if you keep them, so we can remind you and recognize your vehicle in the next photo.',
      'Which reminders we sent you, so you get each one once.',
      'If you turn on notifications, the address your browser gives us to reach that device. We delete it when you turn them off or sign out.',
      'On your device: your login, and whether you chose light or dark.',
    ],
  },
  {
    title: 'What we do not do',
    points: [
      'We never receive your photos. Your own device reads them, and they are gone when you close the window. We never save a full VIN or policy number.',
      'We do not sell your data, show ads or follow you around the web.',
      'We never see your card. You pay tickets on the city’s own website.',
    ],
  },
  {
    title: 'Who else is involved',
    points: [
      'New York City receives the plate and state, never your name or email. When you use Check tickets, your browser asks the city directly, so the city also sees your internet address, as any website does.',
      'Supabase stores the data and runs our server, in the United States.',
      'Google delivers our emails through Gmail, and handles Google sign-in.',
      'If you turn on notifications, the company behind your browser, such as Apple, Google, Mozilla or Microsoft, delivers them. The text is encrypted, so that company cannot read it.',
      'GitHub hosts this website.',
      ...(robotKey
        ? ['Cloudflare checks that a person, not a program, is asking for a login code.']
        : []),
      'These services keep their own short technical records, such as internet addresses.',
    ],
  },
  {
    title: 'Only add vehicles you own or manage',
    points: [
      'City ticket records are public, but following someone else’s vehicle is not what AutoRadar is for.',
    ],
  },
  {
    title: 'Deleting your data',
    points: [
      'Remove a vehicle, and its tickets and dates are deleted from AutoRadar too.',
      'To erase everything, sign in, open Account & privacy, and press Delete my account. It happens right away and cannot be undone. Emails already sent stay in your inbox, and technical records expire on their own.',
    ],
  },
  { title: 'Questions', points: ['Reply to any email from AutoRadar.'] },
];

export default function Privacy() {
  const styles = useStyles();
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Privacy
      </Text>
      <Text style={styles.text}>
        AutoRadar keeps as little as it can. Last updated December 30, 2026.
      </Text>
      {sections.map(({ title, points }) => (
        <View key={title} style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>
            {title}
          </Text>
          {points.map((point) => (
            <Text key={point} style={styles.text}>
              {point}
            </Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  title: { fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -1, color: colors.ink },
  section: { gap: 10 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.ink },
  text: { fontSize: 17, lineHeight: 25, color: colors.ink },
}));
