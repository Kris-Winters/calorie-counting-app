import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CameraBubble,
  CameraTopBar,
  CameraTray,
  GlassButton,
  ScanFrame,
  Shutter,
  TrayAction,
} from '@/components/camera-parts';
import { NewMealSheet } from '@/components/new-meal-sheet';
import type { Meal } from '@/domain/meal/Meal';
import type { Image } from '@/domain/meal/NutritionEstimator';
import { eatenAtFor, logDayFrom, logTimeFrom } from '@/helpers/eaten-at';
import { errorMessage } from '@/helpers/error-message';
import { isSameDay, startOfDay, toDayKey } from '@/helpers/format';
import { colors, sizes, spacing } from '@/theme';

type Shot = { uri: string; image: Image };

const PHOTO_QUALITY = 0.4;

export default function MealPhotoScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string; time?: string; note?: string }>();
  const today = startOfDay(new Date());
  const day = logDayFrom(params.day, today);
  const time = logTimeFrom(params.time);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [taking, setTaking] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [note, setNote] = useState(params.note ?? '');
  const saved = useRef<Meal | null>(null);
  const camera = useRef<ComponentRef<typeof CameraView>>(null);

  const asked = useRef(false);
  useEffect(() => {
    if (permission && !permission.granted && permission.status === 'undetermined' && !asked.current) {
      asked.current = true;
      requestPermission();
    }
  }, [permission, requestPermission]);

  const cameraOn = permission?.granted === true && mountError === null;
  const trayBottom = Math.max(insets.bottom, spacing.sm) + 22;
  const frame = Math.min(width - 2 * spacing.lg, sizes.mealFrame.width);

  const take = async () => {
    if (!camera.current || !cameraReady || taking) return;
    setTaking(true);
    setFailure(null);
    try {
      const picture = await camera.current.takePictureAsync({ base64: true, quality: PHOTO_QUALITY, exif: false });
      if (!picture?.base64) throw new Error('There is no photo; take it again.');
      setShot({ uri: picture.uri, image: { base64: picture.base64, mediaType: 'image/jpeg' } });
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setTaking(false);
    }
  };

  const retake = () => {
    setCameraReady(false);
    setShot(null);
  };

  const closed = () => {
    const meal = saved.current;
    if (meal === null) {
      router.back();
    } else {
      router.dismissTo({ pathname: '/day', params: { day: toDayKey(meal.eatenAt), logged: 'Your meal' } });
    }
  };

  if (shot !== null) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <StatusBar style="dark" />
        <NewMealSheet
          photo={{ image: shot.image, uri: shot.uri, note, onChangeNote: setNote, onRetake: retake }}
          eatenAt={time !== null || !isSameDay(day, today) ? eatenAtFor(day, time, new Date()) : undefined}
          onSaved={(meal) => {
            saved.current = meal;
          }}
          onClosed={closed}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
      <StatusBar style="light" />
      {cameraOn ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          onCameraReady={() => setCameraReady(true)}
          onMountError={(event) => setMountError(event.message)}
        />
      ) : null}
      {cameraOn ? <ScanFrame width={frame} height={frame} centerY={height * 0.44} got={false} sweeping={false} /> : null}
      <CameraTopBar
        top={insets.top}
        title="Photo of your meal"
        left={<GlassButton icon="close" label="Close" onPress={() => router.back()} />}
        right={
          cameraOn ? (
            <GlassButton icon="torch" label={torch ? 'Torch off' : 'Torch on'} on={torch} onPress={() => setTorch((on) => !on)} />
          ) : undefined
        }
      />
      {!cameraOn && permission !== null ? (
        <CameraTray
          bottom={trayBottom}
          title={mountError !== null ? "The camera won't start." : "I can't see without the camera."}
          text={mountError ?? 'Allow the camera to snap your meal, or close this and type it instead.'}>
          {mountError === null ? (
            <View style={{ flexDirection: 'row' }}>
              <TrayAction
                label={permission.canAskAgain ? 'Allow the camera' : 'Open Settings'}
                onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
              />
            </View>
          ) : null}
        </CameraTray>
      ) : null}
      {cameraOn && failure !== null ? (
        <CameraTray bottom={trayBottom} title="I couldn't take that." text={failure}>
          <View style={{ flexDirection: 'row' }}>
            <TrayAction label="Try again" onPress={() => setFailure(null)} />
          </View>
        </CameraTray>
      ) : null}
      {cameraOn && failure === null ? (
        <>
          <CameraBubble bottom={trayBottom + sizes.shutter.outer + 26} busy={taking}>
            {taking ? 'Hold still…' : 'Get the whole plate in.'}
          </CameraBubble>
          <Shutter bottom={trayBottom + 4} onPress={take} disabled={!cameraReady || taking} />
        </>
      ) : null}
    </View>
  );
}
