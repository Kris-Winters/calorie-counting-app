import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CameraBubble,
  CameraTopBar,
  CameraTray,
  GlassButton,
  ScanFrame,
  Shutter,
  TrayAction,
  UnknownSheet,
} from '@/components/camera-parts';
import { ProductSheet, type ProductSource } from '@/components/product-sheet';
import type { Meal } from '@/domain/meal/Meal';
import { Barcode } from '@/domain/product/Barcode';
import type { Product } from '@/domain/product/Product';
import { logDayFrom, logTimeFrom } from '@/helpers/eaten-at';
import { errorMessage } from '@/helpers/error-message';
import { formatLongDay, isSameDay, startOfDay, toDayKey } from '@/helpers/format';
import { productService } from '@/setup/product-service';
import { colors, radius, shadows, sizes, spacing, type } from '@/theme';

type Phase =
  | { kind: 'aiming' }
  | { kind: 'looking'; barcode: Barcode }
  | { kind: 'unknown'; barcode: Barcode }
  | { kind: 'failed'; barcode: Barcode; message: string }
  | { kind: 'label'; barcode: Barcode }
  | { kind: 'reading'; barcode: Barcode }
  | { kind: 'unread'; barcode: Barcode; message: string };

type Opened = { source: ProductSource; barcode: Barcode; product: Product | null; back: Phase };

const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e'] as const;
const PHOTO_QUALITY = 0.4;

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string; time?: string }>();
  const today = startOfDay(new Date());
  const day = logDayFrom(params.day, today);
  const time = logTimeFrom(params.time);
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ kind: 'aiming' });
  const [opened, setOpened] = useState<Opened | null>(null);
  const [torch, setTorch] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [typedBarcode, setTypedBarcode] = useState('');
  const [typedError, setTypedError] = useState<string | null>(null);
  const handled = useRef(false);
  const camera = useRef<ComponentRef<typeof CameraView>>(null);

  const asked = useRef(false);
  useEffect(() => {
    if (permission && !permission.granted && permission.status === 'undetermined' && !asked.current) {
      asked.current = true;
      requestPermission();
    }
  }, [permission, requestPermission]);

  const cameraOn = permission?.granted === true && mountError === null;
  const labelMode = phase.kind === 'label' || phase.kind === 'reading' || phase.kind === 'unread';
  const trayBottom = Math.max(insets.bottom, spacing.sm) + 22;

  const aim = () => {
    handled.current = false;
    setPhase({ kind: 'aiming' });
  };

  const lookUp = async (barcode: Barcode) => {
    setPhase({ kind: 'looking', barcode });
    try {
      const product = await productService.findProduct(barcode);
      if (product === null) {
        setPhase({ kind: 'unknown', barcode });
      } else {
        setOpened({ source: 'found', barcode, product, back: { kind: 'aiming' } });
        setPhase({ kind: 'aiming' });
      }
    } catch (failure) {
      setPhase({ kind: 'failed', barcode, message: errorMessage(failure) });
    }
  };

  const scanned = (result: BarcodeScanningResult) => {
    if (handled.current) return;
    let barcode: Barcode;
    try {
      barcode = new Barcode(result.data);
    } catch {
      return;
    }
    handled.current = true;
    lookUp(barcode);
  };

  const lookUpTyped = () => {
    try {
      const barcode = new Barcode(typedBarcode);
      setTypedError(null);
      handled.current = true;
      lookUp(barcode);
    } catch (failure) {
      setTypedError(errorMessage(failure));
    }
  };

  const typeIn = (barcode: Barcode, back: Phase) => {
    setOpened({ source: 'typed', barcode, product: null, back });
  };

  const takePhoto = async (barcode: Barcode) => {
    if (!camera.current || !cameraReady) return;
    setPhase({ kind: 'reading', barcode });
    try {
      const picture = await camera.current.takePictureAsync({ base64: true, quality: PHOTO_QUALITY, exif: false });
      if (!picture?.base64) throw new Error('There is no photo to read; take it again.');
      const product = await productService.readLabel(barcode, { base64: picture.base64, mediaType: 'image/jpeg' });
      setOpened({ source: 'label', barcode, product, back: { kind: 'unknown', barcode } });
      setPhase({ kind: 'label', barcode });
    } catch (failure) {
      setPhase({ kind: 'unread', barcode, message: errorMessage(failure) });
    }
  };

  const closeSheet = () => {
    if (opened === null) return;
    const back = opened.back;
    setOpened(null);
    if (back.kind === 'aiming') aim();
    else setPhase(back);
  };

  const logged = (meal: Meal, name: string) => {
    router.dismissTo({ pathname: '/day', params: { day: toDayKey(meal.eatenAt), logged: name } });
  };

  const frame = labelMode ? sizes.labelFrame : sizes.scanFrame;
  const frameCenter = labelMode ? height * 0.46 : height * 0.5;
  const got = phase.kind === 'looking' || phase.kind === 'failed' || phase.kind === 'unknown';

  return (
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
      <StatusBar style="light" />
      {cameraOn ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
          onBarcodeScanned={phase.kind === 'aiming' && opened === null ? scanned : undefined}
          onCameraReady={() => setCameraReady(true)}
          onMountError={(event) => setMountError(event.message)}
        />
      ) : null}
      {cameraOn ? (
        <ScanFrame
          width={frame.width}
          height={frame.height}
          centerY={frameCenter}
          got={got}
          sweeping={phase.kind === 'aiming'}
        />
      ) : null}
      <CameraTopBar
        top={insets.top}
        title={labelMode ? 'Photo of the label' : 'Scan a barcode'}
        left={<GlassButton icon="close" label="Close" onPress={() => router.back()} />}
        right={
          cameraOn ? (
            <GlassButton icon="torch" label={torch ? 'Torch off' : 'Torch on'} on={torch} onPress={() => setTorch((on) => !on)} />
          ) : undefined
        }
      />
      {!cameraOn && phase.kind === 'aiming' && permission !== null ? (
        <KeyboardAvoidingView behavior="padding" style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View style={{ flex: 1 }} pointerEvents="box-none">
            <CameraTray
              bottom={trayBottom}
              title={mountError !== null ? "The camera won't start." : "I can't see without the camera."}
              text={typedError ?? 'Type the numbers under the barcode instead.'}
              tone={typedError !== null ? 'error' : 'plain'}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <TextInput
                  value={typedBarcode}
                  onChangeText={(text) => {
                    setTypedBarcode(text.replace(/\D/g, ''));
                    setTypedError(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={14}
                  returnKeyType="search"
                  onSubmitEditing={lookUpTyped}
                  placeholder="5 411188 110835"
                  placeholderTextColor={colors.placeholder}
                  accessibilityLabel="Barcode numbers"
                  cursorColor={colors.green}
                  selectionColor={colors.greenSoft}
                  selectionHandleColor={colors.green}
                  style={[
                    type.label,
                    {
                      flex: 1,
                      height: 36,
                      paddingVertical: 0,
                      paddingHorizontal: 12,
                      borderRadius: radius.field,
                      backgroundColor: colors.soft,
                      boxShadow: shadows.field,
                      letterSpacing: 0.5,
                    },
                  ]}
                />
                <TrayAction label="Look up" onPress={lookUpTyped} />
              </View>
              {mountError === null && permission !== null ? (
                <View style={{ flexDirection: 'row', marginTop: 10 }}>
                  <TrayAction
                    tone="plain"
                    label={permission.canAskAgain ? 'Allow the camera' : 'Open Settings'}
                    onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
                  />
                </View>
              ) : null}
            </CameraTray>
          </View>
        </KeyboardAvoidingView>
      ) : null}
      {cameraOn && phase.kind === 'aiming' && opened === null ? (
        <CameraTray bottom={trayBottom} title="Point me at the barcode." text="I'll look it up for you." />
      ) : null}
      {phase.kind === 'looking' ? (
        <CameraTray bottom={trayBottom} title="Looking it up…" text={phase.barcode.value} busy />
      ) : null}
      {phase.kind === 'failed' ? (
        <CameraTray bottom={trayBottom} title="I couldn't look it up." text={phase.message}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TrayAction label="Type it in" onPress={() => typeIn(phase.barcode, phase)} />
            <TrayAction label="Try again" tone="plain" onPress={() => lookUp(phase.barcode)} />
          </View>
        </CameraTray>
      ) : null}
      {phase.kind === 'label' && opened === null ? (
        <>
          <CameraBubble bottom={trayBottom + sizes.shutter.outer + 26}>Fit the table in the frame.</CameraBubble>
          <Shutter bottom={trayBottom + 4} onPress={() => takePhoto(phase.barcode)} disabled={!cameraReady} />
        </>
      ) : null}
      {phase.kind === 'reading' ? (
        <>
          <CameraBubble bottom={trayBottom + sizes.shutter.outer + 26} busy>
            Reading your label…
          </CameraBubble>
          <Shutter bottom={trayBottom + 4} onPress={() => undefined} disabled />
        </>
      ) : null}
      {phase.kind === 'unread' ? (
        <CameraTray bottom={trayBottom} title="I couldn't read that." text={phase.message}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TrayAction label="Take it again" onPress={() => setPhase({ kind: 'label', barcode: phase.barcode })} />
            <TrayAction label="Type it in" tone="plain" onPress={() => typeIn(phase.barcode, phase)} />
          </View>
        </CameraTray>
      ) : null}
      {phase.kind === 'unknown' ? (
        <UnknownSheet
          bottomInset={insets.bottom}
          canPhoto={cameraOn}
          onPhoto={() => setPhase({ kind: 'label', barcode: phase.barcode })}
          onType={() => typeIn(phase.barcode, phase)}
          onDismiss={aim}
        />
      ) : null}
      {opened !== null ? (
        <ProductSheet
          key={`${opened.source} ${opened.barcode.value}`}
          source={opened.source}
          barcode={opened.barcode}
          product={opened.product}
          day={day}
          time={time}
          logsTo={isSameDay(day, today) ? undefined : formatLongDay(day, today)}
          onLogged={logged}
          onCancel={closeSheet}
        />
      ) : null}
    </View>
  );
}
