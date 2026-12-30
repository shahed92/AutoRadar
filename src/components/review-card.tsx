// One reminder to check before it is saved: closed it shows the result, open it can be edited.
import { Image, Pressable, Text, View } from 'react-native';

import { formatLongDate, monthNames } from '../format';
import { today as todayTyped, readDate, typeDate } from '../period';
import { expiresOn, withDate, type Draft } from '../photos/drafts';
import { photosWork } from '../photos/scan';
import { kindOf, kinds, statusOf } from '../reminders';
import { themed, useTheme } from '../theme';
import { Chip } from './chip';
import { Icon } from './icons';
import { Button, ErrorText, Field } from './ui';

const PHOTO = { width: 84, height: 84, borderRadius: 10 };

export type CardActions = {
  change: (changes: Partial<Draft>) => void;
  /** Opens the camera, or the photo gallery, for a new picture. */
  newPhoto: (from: 'camera' | 'gallery') => void;
  remove: () => void;
  save: () => Promise<void>;
  /** For a photo that was put with the wrong vehicle. */
  move?: () => void;
};

export function ReviewCard({
  draft,
  replaces,
  change,
  newPhoto,
  remove,
  save,
  move,
  only,
}: CardActions & {
  draft: Draft;
  /** The date already saved for the same reminder, if there is one. */
  replaces?: string;
  /** The last one left to save, so its button is the main one. */
  only: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const item = draft.kind && kindOf(draft.kind);
  const date = expiresOn(draft);
  const dateText = date && formatLongDate(date, draft.monthOnly);
  const unsure = (field: Draft['unsure'][number]) => draft.unsure.includes(field);
  /** Changing something also means that it was checked. */
  const edit = (changes: Partial<Draft>, field?: Draft['unsure'][number]) =>
    change({ ...changes, error: '', unsure: draft.unsure.filter((f) => f !== field) });

  if (draft.saved) {
    return (
      <View style={[styles.card, styles.savedCard]}>
        <Icon name="check" size={24} color={colors.paid} thick={2.4} />
        <Text style={[styles.text, { flex: 1 }]}>
          {item?.label} saved{dateText ? `: ${dateText}` : ''}
        </Text>
      </View>
    );
  }

  const check = unsure('expires') || unsure('kind');
  return (
    <View style={[styles.card, (check || !date) && styles.attention]}>
      <View style={styles.top}>
        {draft.preview ? (
          <Image source={{ uri: draft.preview }} accessibilityLabel="Your photo" style={PHOTO} />
        ) : null}
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.titleRow}>
            <Icon name={item?.icon ?? 'picture'} size={24} color={colors.ink} />
            <Text accessibilityRole="header" style={styles.title}>
              {item?.label ?? 'What is this photo?'}
            </Text>
          </View>
          {draft.kind === 'insurance' && draft.company ? (
            <Text style={styles.text}>Provider: {draft.company}</Text>
          ) : null}
          <Text style={[styles.text, !date && styles.missing]}>
            {dateText ? `Expiration: ${dateText}` : 'Expiration: missing'}
          </Text>
          {date && statusOf(date, readDate(todayTyped())!) === 'expired' ? (
            <Text style={styles.small}>This date has already passed.</Text>
          ) : null}
          {date && draft.monthOnly ? (
            <Text style={styles.small}>Reminders count to the last day of the month.</Text>
          ) : null}
          {replaces ? <Text style={styles.small}>Replaces {replaces}.</Text> : null}
        </View>
      </View>

      {draft.note ? <Text style={styles.warning}>{draft.note}</Text> : null}
      {draft.progress !== null ? <Progress done={draft.progress} /> : null}

      {unsure('expires') && date ? (
        <View style={styles.ask}>
          <Text style={styles.warning}>
            We are not sure about this date. Does your document say {dateText}?
          </Text>
          <View style={styles.actions}>
            <Button kind="outline" label="Yes, it is right" onPress={() => edit({}, 'expires')} />
          </View>
        </View>
      ) : null}
      {unsure('kind') && item && !draft.editing ? (
        <Text style={styles.warning}>Please check that this photo shows your {item.noun}.</Text>
      ) : null}

      {draft.editing ? (
        <View style={styles.form}>
          <View style={styles.group}>
            <Text style={styles.label}>Reminder</Text>
            <View accessibilityRole="radiogroup" style={styles.chips}>
              {kinds.map((k) => (
                <Chip
                  key={k.kind}
                  label={k.label}
                  chosen={draft.kind === k.kind}
                  onPress={() =>
                    edit({ kind: k.kind, monthOnly: date ? draft.monthOnly : k.kind === 'inspection' }, 'kind')
                  }
                />
              ))}
            </View>
          </View>

          <View style={styles.group}>
            <Text style={styles.label}>Expiration date</Text>
            <View accessibilityRole="radiogroup" style={styles.chips}>
              <Chip label="Exact date" chosen={!draft.monthOnly} onPress={() => edit({ monthOnly: false }, 'expires')} />
              <Chip label="Month and year" chosen={draft.monthOnly} onPress={() => edit({ monthOnly: true }, 'expires')} />
            </View>
            {draft.seen.length > 0 && !date ? (
              <>
                <Text style={styles.small}>
                  We saw these dates but could not tell which one is the expiration date. Choose it
                  here, or type it.
                </Text>
                <View style={styles.chips}>
                  {draft.seen.map((seen) => (
                    <Chip
                      key={seen}
                      label={formatLongDate(seen)}
                      chosen={false}
                      onPress={() => edit(withDate(seen), 'expires')}
                    />
                  ))}
                </View>
              </>
            ) : null}
            {draft.monthOnly ? (
              <>
                <View accessibilityRole="radiogroup" accessibilityLabel="Month" style={styles.chips}>
                  {monthNames.map((name, i) => (
                    <Chip
                      key={name}
                      label={name}
                      chosen={draft.month === i + 1}
                      onPress={() => edit({ month: i + 1 }, 'expires')}
                    />
                  ))}
                </View>
                <Field
                  label="Year"
                  value={draft.year}
                  placeholder="2027"
                  inputMode="numeric"
                  maxLength={4}
                  onChangeText={(year) => edit({ year: year.replace(/\D/g, '') }, 'expires')}
                />
              </>
            ) : (
              <Field
                label="Month/day/year"
                value={draft.date}
                placeholder="06/15/2027"
                inputMode="numeric"
                maxLength={10}
                error={draft.date.length === 10 && !date ? 'This date does not exist.' : ''}
                onChangeText={(text) => edit({ date: typeDate(text) }, 'expires')}
              />
            )}
          </View>

          {draft.kind === 'insurance' ? (
            <>
              <Field
                label={unsure('company') ? 'Insurance company (please check)' : 'Insurance company'}
                value={draft.company}
                maxLength={60}
                onChangeText={(company) => edit({ company }, 'company')}
              />
              <Field
                label={unsure('effective') ? 'Effective date (please check)' : 'Effective date (optional)'}
                value={draft.effective}
                placeholder="02/20/2027"
                inputMode="numeric"
                maxLength={10}
                onChangeText={(text) => edit({ effective: typeDate(text) }, 'effective')}
              />
            </>
          ) : null}
          {draft.kind === 'insurance' || draft.kind === 'inspection' ? (
            <Field
              label={`Last 4 of the ${draft.kind === 'insurance' ? 'policy' : 'sticker'} number ${unsure('reference') ? '(please check)' : '(optional)'}`}
              value={draft.reference}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={4}
              onChangeText={(text) =>
                edit({ reference: text.toUpperCase().replace(/[^A-Z0-9]/g, '') }, 'reference')
              }
            />
          ) : null}
          {draft.preview ? (
            <View style={styles.three}>
              <View style={styles.third}>
                <Field
                  label={unsure('make') ? 'Make (check)' : 'Make'}
                  value={draft.make}
                  maxLength={30}
                  onChangeText={(make) => edit({ make }, 'make')}
                />
              </View>
              <View style={styles.third}>
                <Field
                  label={unsure('model') ? 'Model (check)' : 'Model'}
                  value={draft.model}
                  maxLength={30}
                  onChangeText={(model) => edit({ model }, 'model')}
                />
              </View>
              <View style={styles.third}>
                <Field
                  label="Vehicle year"
                  value={draft.modelYear}
                  inputMode="numeric"
                  maxLength={4}
                  onChangeText={(text) => edit({ modelYear: text.replace(/\D/g, '') }, 'year')}
                />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <ErrorText>{draft.error}</ErrorText>
      <Button
        kind={only ? 'primary' : 'outline'}
        label="Save Reminder" disabled={draft.progress !== null} onPress={save} />
      <View style={styles.links}>
        <TextLink
          label={draft.editing ? 'Close Details' : 'Edit Details'}
          onPress={() => change({ editing: !draft.editing })}
        />
        {draft.preview && photosWork ? (
          <>
            <TextLink label="Retake Photo" onPress={() => newPhoto('camera')} />
            <TextLink label="Replace Photo" onPress={() => newPhoto('gallery')} />
          </>
        ) : null}
        {move ? <TextLink label="Different vehicle" onPress={move} /> : null}
        <TextLink label={draft.preview ? 'Remove Photo' : 'Remove'} onPress={remove} />
      </View>
    </View>
  );
}

export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

export function Progress({ done }: { done: number }) {
  const styles = useStyles();
  const percent = Math.round(done * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Reading this photo"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      style={styles.track}
    >
      <View style={[styles.bar, { width: `${Math.max(4, percent)}%` }]} />
    </View>
  );
}

const useStyles = themed((colors) => ({
  card: {
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  savedCard: { flexDirection: 'row', alignItems: 'center' },
  attention: { borderColor: colors.yellow, borderWidth: 2 },
  top: { flexDirection: 'row', gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.ink },
  text: { fontSize: 17, lineHeight: 24, color: colors.ink },
  missing: { fontWeight: '600', color: colors.alert },
  small: { fontSize: 15, lineHeight: 21, color: colors.muted },
  warning: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.accent },
  ask: { gap: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  form: { gap: 16 },
  group: { gap: 10 },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  three: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  third: { flexGrow: 1, flexBasis: 130 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: {
    fontSize: 16,
    fontWeight: '600',
    textDecorationLine: 'underline',
    color: colors.ink,
  },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.field },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.yellow },
}));
