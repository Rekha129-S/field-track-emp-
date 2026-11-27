import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import WebView from "react-native-webview";

const portalUrl = process.env.EXPO_PUBLIC_PORTAL_URL;

function isBridgeMessage(value: unknown): value is { type: string; requestId: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string" &&
    "requestId" in value &&
    typeof value.requestId === "string"
  );
}

export default function App() {
  const webView = useRef<WebView<{}> | null>(null);
  const camera = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [captureRequest, setCaptureRequest] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  function finishCapture(requestId: string, dataUrl: string | null, error: string | null) {
    const result = JSON.stringify([requestId, dataUrl, error]);
    webView.current?.injectJavaScript(
      `if(window.__fieldTrackSelfieResult){window.__fieldTrackSelfieResult(...${result});} true;`,
    );
    setCaptureRequest(null);
    setCameraReady(false);
  }

  function finishLocation(requestId: string, lat: number | null, lng: number | null, error: string | null) {
    const result = JSON.stringify([requestId, lat, lng, error]);
    webView.current?.injectJavaScript(
      `if(window.__fieldTrackLocationResult){window.__fieldTrackLocationResult(...${result});} true;`,
    );
  }

  async function requestLocation(requestId: string) {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        finishLocation(requestId, null, null, "Location permission is required to check in.");
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        finishLocation(requestId, null, null, "Turn on Location on your phone, then try again.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      finishLocation(requestId, position.coords.latitude, position.coords.longitude, null);
    } catch (error) {
      finishLocation(
        requestId,
        null,
        null,
        error instanceof Error ? error.message : "Could not read the phone's location.",
      );
    }
  }

  async function handleWebViewMessage(data: string) {
    let message: unknown;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (!isBridgeMessage(message)) return;
    if (message.type === "fieldtrack:location-request") {
      await requestLocation(message.requestId);
      return;
    }
    if (message.type === "fieldtrack:selfie-cancel") {
      if (captureRequest === message.requestId) {
        setCaptureRequest(null);
        setCameraReady(false);
      }
      return;
    }
    if (message.type !== "fieldtrack:selfie-request") return;

    try {
      const permission = cameraPermission?.granted ? cameraPermission : await requestCameraPermission();
      if (!permission.granted) {
        finishCapture(message.requestId, null, "Camera permission is required to take a check-in selfie.");
        return;
      }
      setCameraReady(false);
      setCaptureRequest(message.requestId);
    } catch (error) {
      finishCapture(
        message.requestId,
        null,
        error instanceof Error ? error.message : "Could not request camera permission.",
      );
    }
  }

  async function takeSelfie() {
    const requestId = captureRequest;
    if (!requestId || !cameraReady || !camera.current) return;
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.45, base64: true });
      if (!picture.base64) throw new Error("The camera did not return a photo.");
      finishCapture(requestId, `data:image/jpeg;base64,${picture.base64}`, null);
    } catch (error) {
      finishCapture(requestId, null, error instanceof Error ? error.message : "Could not capture the selfie.");
    }
  }

  if (!portalUrl) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>FieldTrack portal URL is missing</Text>
        <Text style={styles.message}>Set EXPO_PUBLIC_PORTAL_URL in mobile/.env.local, then restart Expo.</Text>
        <StatusBar style="dark" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <WebView<{}>
        ref={webView}
        source={{ uri: portalUrl }}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        thirdPartyCookiesEnabled
        onMessage={(event) => void handleWebViewMessage(event.nativeEvent.data)}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2f6bff" />
            <Text style={styles.message}>Opening FieldTrack…</Text>
          </View>
        )}
        onLoadStart={() => setLoadError("")}
        onError={(event) => setLoadError(event.nativeEvent.description || "Could not connect to FieldTrack.")}
      />
      {loadError ? (
        <View style={styles.error}>
          <Text style={styles.title}>Can’t reach the portal</Text>
          <Text style={styles.message}>Make sure your phone and computer are on the same Wi-Fi and the portal is running.</Text>
          <Pressable onPress={() => webView.current?.reload()} style={styles.button}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {captureRequest ? (
        <View style={styles.cameraOverlay}>
          <CameraView
            ref={camera}
            style={styles.camera}
            facing="front"
            mirror
            onCameraReady={() => setCameraReady(true)}
            onMountError={(event) => finishCapture(captureRequest, null, event.message)}
          />
          <View style={styles.cameraControls}>
            <Pressable onPress={() => finishCapture(captureRequest, null, null)} style={styles.button}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => void takeSelfie()}
              disabled={!cameraReady}
              style={[styles.button, styles.captureButton, !cameraReady && styles.disabledButton]}
            >
              <Text style={styles.buttonText}>{cameraReady ? "Take selfie" : "Starting camera…"}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eef2f7",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: "#eef2f7",
  },
  title: {
    color: "#122033",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  message: {
    color: "#64748b",
    fontSize: 14,
    textAlign: "center",
  },
  error: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
    backgroundColor: "#eef2f7",
  },
  button: {
    borderRadius: 12,
    backgroundColor: "#2f6bff",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    position: "absolute",
    right: 24,
    bottom: 36,
    left: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  captureButton: {
    backgroundColor: "#12a879",
  },
  disabledButton: {
    opacity: 0.55,
  },
});
