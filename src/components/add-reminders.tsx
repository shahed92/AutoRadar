// "Add from Photos": choose photos, read them on this device, check the details, then save.
// It opens over the page someone is on. Nothing is saved before they press a Save button.
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { messageFor } from '../backend/types';
import { formatLongDate } from '../format';
import { CameraWindow } from '../photos/camera-window';
import {
  draftFromPhoto,
  draftFromReminder,
  emptyDraft,
  newDetails,
  plateIsValid,
  toReminder,
  whatIsMissing,
  type Draft,
} from '../photos/drafts';
import { difference, LOOKS_THE_SAME, MOST_PHOTOS } from '../photos/files';
import { matchVehicles, targetKey, type Target } from '../photos/match';
import {
  canUseCameraWindow,
  choosePhotos,
  photosWork,
  preparePhoto,
  releasePhoto,
  startReader,
  type Photo,
  type PhotoReader,
  type Result,
} from '../photos/scan';
import { useAppState } from '../state/app-state';
import { brand, themed, useTheme } from '../theme';
import type { ReminderKind, VehicleReminder } from '../types';
import { Chip } from './chip';
import { Icon, type IconName } from './icons';
import { Progress, ReviewCard, TextLink } from './review-card';
import { Button, ErrorText, Field } from './ui';

type Start = {
  /** The page it was opened from. */
  kind?: ReminderKind;
  vehicleId?: string;
  /** Skips the photos and goes straight to typing. */
  manual?: boolean;
  /** Changes a reminder that is already saved. */
  reminder?: VehicleReminder;
};

const OpenContext = createContext<(start?: Start) => void>(() => {});
export const useAddReminders = () => useContext(OpenContext);

export function AddRemindersProvider({ children }: { children: ReactNode }) {
  const [start, setStart] = useState<Start | null>(null);
  return (
    <OpenContext.Provider value={(chosen = {}) => setStart(chosen)}>
      {children}
      {start ? <Sheet start={start} onClose={() => setStart(null)} /> : null}
    </OpenContext.Provider>
  );
}

const PHOTO = { width: 150, height: 150, borderRadius: 12 };

let lastId = 0;
const newId = () => `draft${++lastId}`;

/** A photo waiting to be read. */
type Waiting = Photo & { progress: number | null; note: string };

function firstDraft({ kind, vehicleId, manual, reminder }: Start): Draft[] {
  if (reminder) return [draftFromReminder(newId(), reminder)];
  if (!manual) return [];
  return [
    emptyDraft(newId(), {
      kind: kind ?? null,
      monthOnly: kind === 'inspection',
      target: vehicleId ? { id: vehicleId } : null,
      confirmed: !!vehicleId,
    }),
  ];
}

function Sheet({ start, onClose }: { start: Start; onClose: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = window.width >= 700;
  const { vehicles, reminders, addVehicle, saveReminder } = useAppState();

  const [photos, setPhotos] = useState<Waiting[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>(() => firstDraft(start));
  const [reviewing, setReviewing] = useState(drafts.length > 0);
  const [preparing, setPreparing] = useState(0);
  const [reading, setReading] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [dragging, setDragging] = useState(false);
  /** The camera window is open, for a new photo or to replace the one with this id. */
  const [camera, setCamera] = useState<{ replace?: string } | null>(null);

  // Everything a photo uses is let go when this closes, even in the middle of reading.
  const open = useRef(true);
  const reader = useRef<PhotoReader | null>(null);
  const previews = useRef(new Set<Photo>());
  useEffect(() => {
    open.current = true;
    const used = previews.current;
    return () => {
      open.current = false;
      reader.current?.close();
      reader.current = null;
      used.forEach(releasePhoto);
      used.clear();
    };
  }, []);

  const release = (preview: string | null) => {
    for (const photo of previews.current) {
      if (photo.preview !== preview) continue;
      releasePhoto(photo);
      previews.current.delete(photo);
    }
  };
  const changeDraft = (id: string, changes: Partial<Draft>) =>
    setDrafts((all) => all.map((d) => (d.id === id ? { ...d, ...changes } : d)));
  const complain = (problem: string) => setProblems((all) => [...new Set([...all, problem])]);

  // ---- Photos

  async function prepare(file: Blob) {
    const photo = await preparePhoto(file);
    if (!open.current) {
      releasePhoto(photo);
      return null;
    }
    previews.current.add(photo);
    return photo;
  }

  const waiting = useRef(photos);
  useEffect(() => {
    waiting.current = photos;
  });

  async function addPhotos(files: Blob[], replace?: string) {
    setProblems([]);
    setPreparing((n) => n + files.length);
    let all = waiting.current;
    for (const file of files) {
      try {
        if (!open.current) return;
        if (!replace && all.length >= MOST_PHOTOS) {
          complain(`You can read up to ${MOST_PHOTOS} photos at a time. Save these first, then add more.`);
          continue;
        }
        const photo = await prepare(file);
        if (!photo) return;
        const others = waiting.current.filter((p) => p.id !== replace);
        if (others.some((p) => p.hash === photo.hash)) {
          release(photo.preview);
          complain('You already added this photo, so we kept only one.');
          continue;
        }
        const alike = others.some((p) => difference(p.fingerprint, photo.fingerprint) <= LOOKS_THE_SAME);
        const ready: Waiting = {
          ...photo,
          progress: null,
          note: photo.blurry ? 'Looks blurry' : alike ? 'Looks like another photo' : '',
        };
        if (replace) release(all.find((p) => p.id === replace)?.preview ?? null);
        all = replace
          ? waiting.current.map((p) => (p.id === replace ? ready : p))
          : [...waiting.current, ready];
        waiting.current = all;
        setPhotos(all);
      } catch (problem) {
        complain(messageFor(problem));
      } finally {
        setPreparing((n) => n - 1);
      }
    }
  }

  function removePhoto(photo: Waiting) {
    release(photo.preview);
    setPhotos((all) => all.filter((p) => p.id !== photo.id));
  }

  /** The phone's own camera or gallery, or the camera window on a computer. */
  function getPhotos(from: 'camera' | 'gallery', replace?: string) {
    if (from === 'camera' && canUseCameraWindow()) return setCamera({ replace });
    choosePhotos(from, (files) => gotPhotos(from === 'camera' || replace ? files.slice(0, 1) : files, replace));
  }

  function gotPhotos(files: Blob[], replace?: string) {
    if (replace && drafts.some((d) => d.id === replace)) replaceInDraft(replace, files[0]);
    else addPhotos(files, replace);
  }

  const savedPlates = vehicles.map((v) => v.plate);

  async function getReader() {
    reader.current ??= await startReader();
    if (open.current) return reader.current;
    reader.current?.close();
    return null;
  }

  function closeReader() {
    reader.current?.close();
    reader.current = null;
  }

  async function extract() {
    setProblems([]);
    setReading(true);
    setCamera(null);
    const list = photos;
    try {
      const tool = await getReader();
      if (!tool) return;
      const results: Result[] = [];
      for (const photo of list) {
        const progress = (done: number) =>
          setPhotos((all) => all.map((p) => (p.id === photo.id ? { ...p, progress: done } : p)));
        progress(0);
        try {
          results.push(await tool.read(photo.picture!, savedPlates, progress));
        } catch {
          // One bad photo must not lose the others. It can be typed in or taken again.
          results.push({ kind: null, kindSure: false, fields: {}, dates: [], unreadable: true });
        }
        if (!open.current) return;
      }
      const matches = matchVehicles(results, vehicles, start.vehicleId);
      const made = list.map((photo, i) =>
        draftFromPhoto(newId(), photo, results[i], matches[i], start.kind ?? null),
      );
      setDrafts((all) => [...all, ...made]);
      setPhotos([]); // This lets go of the full pictures. Only the small previews stay.
      setReviewing(true);
    } catch (problem) {
      if (open.current) {
        complain(messageFor(problem));
        setPhotos((all) => all.map((p) => ({ ...p, progress: null })));
      }
    } finally {
      closeReader();
      if (open.current) setReading(false);
    }
  }

  /** Reads a new photo for one card. The vehicle the person confirmed stays if it still fits. */
  async function replaceInDraft(id: string, file: Blob) {
    const old = drafts.find((d) => d.id === id)!;
    changeDraft(id, { progress: 0, error: '' });
    try {
      const photo = await prepare(file);
      const tool = photo && (await getReader());
      if (!photo || !tool) return;
      const result = await tool.read(photo.picture!, savedPlates, (progress) => changeDraft(id, { progress }));
      if (!open.current) return;
      const [match] = matchVehicles([result], vehicles, start.vehicleId);
      const same = !match.target || targetKey(match.target) === targetKey(old.target);
      release(old.preview);
      setDrafts((all) =>
        all.map((d) =>
          d.id !== id
            ? d
            : {
                ...draftFromPhoto(id, photo, result, match, old.kind),
                ...(same && { target: d.target, why: d.why, confirmed: d.confirmed }),
              },
        ),
      );
    } catch (problem) {
      if (open.current) changeDraft(id, { progress: null, error: messageFor(problem) });
    } finally {
      closeReader();
    }
  }

  // ---- Saving

  /** Saves the given cards. Vehicles that are new are added first, once each. */
  async function save(list: Draft[]) {
    const added = new Map<string, string>();
    for (const draft of list) {
      const missing = whatIsMissing(draft, drafts);
      if (missing) {
        changeDraft(draft.id, { error: missing });
        continue;
      }
      const key = targetKey(draft.target);
      try {
        let id: string | undefined;
        if ('id' in draft.target!) id = draft.target.id;
        else {
          const { plate, state } = draft.target!;
          id = added.get(key) ?? vehicles.find((v) => v.plate === plate && v.state === state)?.id;
          if (!id) {
            id = await addVehicle({ plate, state, nickname: '' });
            added.set(key, id);
            const target = { id };
            setDrafts((all) => all.map((d) => (targetKey(d.target) === key ? { ...d, target } : d)));
          }
        }
        const vehicle = vehicles.find((v) => v.id === id);
        await saveReminder(toReminder(draft, id), newDetails(draft, vehicle));
        release(draft.preview);
        changeDraft(draft.id, { saved: true, preview: null, editing: false, error: '' });
      } catch (problem) {
        changeDraft(draft.id, { error: messageFor(problem) });
      }
    }
  }

  function remove(draft: Draft) {
    release(draft.preview);
    const left = drafts.filter((d) => d.id !== draft.id);
    setDrafts(left);
    if (left.length === 0) {
      if (start.manual || start.reminder) onClose();
      else setReviewing(false);
    }
  }

  const unsaved = drafts.filter((d) => !d.saved);
  const finished = drafts.length > 0 && unsaved.length === 0 && photos.length === 0;
  const askFirst = photos.length > 0 || unsaved.some((d) => d.preview);
  const close = () => (askFirst && !asking ? setAsking(true) : onClose());

  // ---- Dropping pictures from a computer's folder

  const box = useRef<ComponentRef<typeof View>>(null);
  const canDrop = photosWork && !reviewing && !reading;
  const drop = useRef(addPhotos);
  useEffect(() => {
    drop.current = addPhotos;
  });
  useEffect(() => {
    const area = box.current as unknown as HTMLElement | null;
    if (Platform.OS !== 'web' || !area) return;
    const over = (event: DragEvent) => {
      event.preventDefault(); // Otherwise the browser would open the picture instead of this page.
      if (canDrop) setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (!area.contains(event.relatedTarget as Node | null)) setDragging(false);
    };
    const dropped = (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      if (canDrop) drop.current([...(event.dataTransfer?.files ?? [])]);
    };
    area.addEventListener('dragover', over);
    area.addEventListener('dragleave', leave);
    area.addEventListener('drop', dropped);
    return () => {
      area.removeEventListener('dragover', over);
      area.removeEventListener('dragleave', leave);
      area.removeEventListener('drop', dropped);
    };
  }, [canDrop]);

  // ---- What it looks like

  const option = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.option, wide && styles.optionWide, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={28} color={colors.ink} />
      <Text style={styles.optionText}>{label}</Text>
    </Pressable>
  );
  const typeInstead = () => {
    setDrafts((all) => [...all, ...firstDraft({ ...start, manual: true })]);
    setReviewing(true);
  };

  const choosing = (
    <>
      <Text style={styles.text}>
        {photosWork
          ? "Take or upload photos of your registration, insurance, or inspection sticker. We'll extract the details for you."
          : 'Reading photos works on the AutoRadar website. Here you can type the details.'}
      </Text>
      {reading ? null : (
        <View style={[styles.options, wide && { flexDirection: 'row' }]}>
          {photosWork
            ? [
                option('camera', photos.length > 0 ? 'Take Another Photo' : 'Take a Photo', () => getPhotos('camera')),
                option('picture', 'Choose from Gallery', () => getPhotos('gallery')),
              ]
            : null}
          {option('pencil', 'Enter Manually', typeInstead)}
        </View>
      )}
      {camera && !reading ? cameraWindow() : null}
      {canDrop && canUseCameraWindow() ? (
        <View style={[styles.drop, dragging && styles.dropping]}>
          <Text style={styles.small}>
            {dragging ? 'Let go to add these pictures' : 'Or drag pictures here'}
          </Text>
        </View>
      ) : null}
      {problems.map((problem) => (
        <ErrorText key={problem}>{problem}</ErrorText>
      ))}
      {photos.length > 0 || preparing > 0 ? (
        <View style={styles.photos}>
          {photos.map((photo, i) => (
            <View key={photo.id} style={styles.photoBox}>
              <Image
                source={{ uri: photo.preview }}
                accessibilityLabel={`Photo ${i + 1}`}
                resizeMode="cover"
                style={PHOTO}
              />
              {reading ? (
                <View style={{ gap: 6, paddingVertical: 8 }}>
                  <Progress done={photo.progress ?? 0} />
                  <Text style={styles.small}>
                    {photo.progress === null
                      ? 'Waiting'
                      : photo.progress >= 1
                        ? 'Done'
                        : `Reading ${Math.round(photo.progress * 100)}%`}
                  </Text>
                </View>
              ) : (
                <>
                  {photo.note ? <Text style={styles.photoNote}>{photo.note}</Text> : null}
                  <View style={styles.photoLinks}>
                    <TextLink label="Retake" onPress={() => getPhotos('camera', photo.id)} />
                    <TextLink label="Remove" onPress={() => removePhoto(photo)} />
                  </View>
                </>
              )}
            </View>
          ))}
          {preparing > 0 ? (
            <View style={[PHOTO, styles.preparing]}>
              <Text style={styles.small}>Getting ready…</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {reading ? (
        <Text accessibilityLiveRegion="polite" style={styles.small}>
          Reading your photos on this device. The first time can take a little longer.
        </Text>
      ) : photosWork ? (
        <Text style={styles.small}>
          Your photos stay on this device. They are not uploaded or kept.
        </Text>
      ) : null}
    </>
  );

  function cameraWindow() {
    const replace = camera?.replace;
    return (
      <CameraWindow
        key={replace ?? 'new'}
        onPhoto={(photo) => {
          gotPhotos([photo], replace);
          if (replace) setCamera(null);
        }}
        onDone={() => setCamera(null)}
      />
    );
  }

  // Cards for the same vehicle are shown together. The vehicle is confirmed once for all of them.
  const groups = new Map<string, Draft[]>();
  for (const draft of drafts) {
    // Until its vehicle is known, a card stays on its own.
    const known = draft.target && !('plate' in draft.target && !draft.target.plate);
    const key = known ? targetKey(draft.target) : draft.id;
    groups.set(key, [...(groups.get(key) ?? []), draft]);
  }

  const review = (
    <>
      <Text style={styles.text}>
        {start.reminder
          ? 'Change the details, then save.'
          : 'Check each detail against your document. Nothing is saved until you press Save.'}
      </Text>
      {[...groups.values()].map((group) => (
        <View key={group[0].id} style={styles.vehicle}>
          <VehicleChoice
            group={group}
            locked={!!start.reminder || group.every((d) => d.saved)}
            onChange={(changes) => {
              const ids = group.filter((d) => !d.saved).map((d) => d.id);
              setDrafts((all) => all.map((d) => (ids.includes(d.id) ? { ...d, ...changes, error: '' } : d)));
            }}
            onSplit={(id) => changeDraft(id, { target: null, why: '', confirmed: false })}
          />
          {group.map((draft) => {
            const old =
              draft.target && 'id' in draft.target
                ? reminders.find(
                    (r) => 'id' in draft.target! && r.vehicleId === draft.target.id && r.kind === draft.kind,
                  )
                : undefined;
            return (
              <View key={draft.id} style={{ gap: 12 }}>
                <ReviewCard
                  draft={draft}
                  replaces={old && !start.reminder ? formatLongDate(old.expiresOn, old.monthOnly) : undefined}
                  change={(changes) => changeDraft(draft.id, changes)}
                  newPhoto={(from) => getPhotos(from, draft.id)}
                  remove={() => remove(draft)}
                  save={() => save([draft])}
                />
                {camera?.replace === draft.id ? cameraWindow() : null}
              </View>
            );
          })}
        </View>
      ))}
    </>
  );

  const busyCard = drafts.some((d) => d.progress !== null);
  let footer: ReactNode = null;
  if (asking) {
    footer = (
      <>
        <Text style={styles.ask}>Close without saving? Your photos and changes will be lost.</Text>
        <View style={styles.footerRow}>
          <Button kind="danger" label="Close without saving" onPress={onClose} />
          <Button kind="outline" label="Keep going" onPress={() => setAsking(false)} />
        </View>
      </>
    );
  } else if (finished) {
    footer = (
      <>
        <Text accessibilityLiveRegion="polite" style={styles.ask}>
          Saved. We will remind you by email and in the app before each date.
        </Text>
        <Button label="Done" onPress={onClose} />
      </>
    );
  } else if (reviewing && !start.reminder) {
    footer = (
      <View style={styles.footerRow}>
        {unsaved.length > 1 ? (
          <Button label="Save All Reminders" disabled={busyCard} onPress={() => save(unsaved)} />
        ) : null}
        <Button
          kind="outline"
          label={photosWork ? 'Add more photos' : 'Add another'}
          disabled={busyCard}
          onPress={() => (photosWork ? setReviewing(false) : typeInstead())}
        />
      </View>
    );
  } else if (!reviewing && photosWork) {
    footer = (
      <View style={styles.footerRow}>
        <Button
          label={reading ? 'Reading…' : 'Extract Details'}
          disabled={photos.length === 0 || preparing > 0 || reading}
          onPress={extract}
        />
        {drafts.length > 0 && !reading ? (
          <Button kind="outline" label="Back to review" onPress={() => setReviewing(true)} />
        ) : null}
      </View>
    );
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={[styles.over, wide && styles.overWide]}>
        <View
          ref={box}
          style={[
            styles.sheet,
            wide ? [styles.sheetWide, { maxHeight: window.height - 48 }] : { paddingTop: insets.top },
          ]}
        >
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.heading}>
              {start.reminder ? 'Edit reminder' : 'Add vehicle reminders'}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}>
              <Icon name="close" size={22} color={colors.ink} thick={2} />
            </Pressable>
          </View>
          <ScrollView
            style={wide ? { flexGrow: 0, flexShrink: 1 } : { flex: 1 }}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {reviewing ? review : choosing}
          </ScrollView>
          {footer ? (
            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>{footer}</View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/** Which vehicle a group of cards is for. A suggestion counts only after "Yes" is pressed. */
function VehicleChoice({
  group,
  locked,
  onChange,
  onSplit,
}: {
  group: Draft[];
  locked: boolean;
  onChange: (changes: { target: Target | null; why: string; confirmed: boolean }) => void;
  onSplit: (id: string) => void;
}) {
  const styles = useStyles();
  const { vehicles } = useAppState();
  const [changing, setChanging] = useState(false);
  const { target, why } = group[0];
  const confirmed = group.every((d) => d.confirmed);
  const saved = target && 'id' in target ? vehicles.find((v) => v.id === target.id) : undefined;
  const fresh = target && 'plate' in target ? target : null;
  const name = saved
    ? `${saved.plate} (${saved.state})${saved.nickname ? `, ${saved.nickname}` : ''}`
    : fresh
      ? `${fresh.plate || 'New vehicle'}${fresh.state ? ` (${fresh.state})` : ''}`
      : '';
  const split = group.filter((d) => d.preview && !d.saved);

  if (locked || (confirmed && !changing)) {
    return (
      <View style={styles.vehicleRow}>
        <Icon name="check" size={20} color="#1f9d61" thick={2.6} />
        <Text style={styles.vehicleName}>{name}</Text>
        {locked ? null : <TextLink label="Change vehicle" onPress={() => setChanging(true)} />}
      </View>
    );
  }

  const choose = (chosen: Target, sure: boolean) => {
    onChange({ target: chosen, why: '', confirmed: sure });
    if (sure) setChanging(false);
  };
  return (
    <View style={styles.vehicleBox}>
      <Text style={styles.vehicleName}>
        {saved && !changing ? `Is this for ${name}?` : fresh && !changing ? `Add ${name} as a new vehicle?` : 'Which vehicle is this for?'}
      </Text>
      {why ? <Text style={styles.small}>{why}</Text> : null}
      {saved && !changing ? (
        <View style={styles.footerRow}>
          <Button label={`Yes, ${saved.plate}`} onPress={() => choose({ id: saved.id }, true)} />
          <Button kind="outline" label="No, choose another" onPress={() => setChanging(true)} />
        </View>
      ) : (
        <>
          {vehicles.length > 0 ? (
            <View accessibilityRole="radiogroup" style={styles.chips}>
              {vehicles.map((v) => (
                <Chip
                  key={v.id}
                  label={`${v.plate} (${v.state})`}
                  chosen={false}
                  onPress={() => choose({ id: v.id }, true)}
                />
              ))}
              <Chip
                label="New vehicle"
                chosen={!!fresh}
                onPress={() => choose({ plate: '', state: 'NY' }, false)}
              />
            </View>
          ) : fresh ? null : (
            <Button kind="outline" label="Add a new vehicle" onPress={() => choose({ plate: '', state: 'NY' }, false)} />
          )}
          {fresh ? (
            <>
              <View style={styles.newVehicle}>
                <View style={{ flex: 2 }}>
                  <Field
                    label="Plate number"
                    value={fresh.plate}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={8}
                    onChangeText={(text) =>
                      choose({ ...fresh, plate: text.toUpperCase().replace(/[^A-Z0-9]/g, '') }, false)
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="State"
                    value={fresh.state}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={2}
                    onChangeText={(text) =>
                      choose({ ...fresh, state: text.toUpperCase().replace(/[^A-Z]/g, '') }, false)
                    }
                  />
                </View>
              </View>
              <Button
                label={`Yes, add ${fresh.plate || 'this vehicle'}`}
                disabled={!plateIsValid(fresh.plate, fresh.state)}
                onPress={() => choose(fresh, true)}
              />
              <Text style={styles.small}>
                It is added when you save. We also check it for NYC tickets.
              </Text>
            </>
          ) : null}
        </>
      )}
      {target && split.length > 1 ? (
        <View style={{ gap: 2 }}>
          <Text style={styles.small}>Not all for the same vehicle?</Text>
          {split.map((d, i) => (
            <TextLink
              key={d.id}
              label={`Move photo ${i + 1}${d.kind ? ` (${d.kind})` : ''} to another vehicle`}
              onPress={() => onSplit(d.id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The button that opens it, for any page. */
export function AddFromPhotos({ big, ...start }: Start & { big?: boolean }) {
  const open = useAddReminders();
  return (
    <Button
      label="Add from Photos"
      big={big}
      icon={<Icon name="camera" size={22} color={brand.onYellow} thick={2} />}
      onPress={() => open(start)}
    />
  );
}

const useStyles = themed((colors) => ({
  over: { flex: 1, backgroundColor: colors.surface },
  overWide: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: { flex: 1, width: '100%', backgroundColor: colors.surface },
  sheetWide: { flex: undefined, maxWidth: 720, borderRadius: 18, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10, paddingTop: 14 },
  heading: { flex: 1, fontSize: 24, lineHeight: 30, fontWeight: '800', color: colors.ink },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20, paddingTop: 10, gap: 18 },
  text: { fontSize: 17, lineHeight: 24, color: colors.ink },
  small: { fontSize: 15, lineHeight: 21, color: colors.muted },
  options: { gap: 12 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionWide: { flex: 1, flexDirection: 'column', justifyContent: 'center', gap: 10, minHeight: 112 },
  optionText: { fontSize: 17, fontWeight: '600', textAlign: 'center', color: colors.ink },
  drop: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.line,
  },
  dropping: { borderColor: colors.yellow, backgroundColor: colors.active },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  photoBox: { width: 150 },
  preparing: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.field },
  photoNote: { fontSize: 14, lineHeight: 19, marginTop: 6, fontWeight: '600', color: colors.accent },
  photoLinks: { flexDirection: 'row', justifyContent: 'space-between' },
  vehicle: { gap: 12 },
  vehicleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, minHeight: 44 },
  vehicleName: { flexShrink: 1, fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.ink },
  vehicleBox: { gap: 12, padding: 16, borderRadius: 14, backgroundColor: colors.field },
  newVehicle: { flexDirection: 'row', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: colors.line },
  footerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  ask: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.ink },
}));
