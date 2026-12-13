import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { COLORS } from '../../theme/colors';

export default function GuardScanScreen() {
  const { authRequest } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [passCode, setPassCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [scanMsg, setScanMsg] = useState('');
  const [error, setError] = useState('');

  const verifyCode = async (codeToCheck) => {
    const cleaned = String(codeToCheck || passCode).trim();
    if (cleaned.length < 4) {
      setError('Enter or scan a valid pass code.');
      return;
    }

    setLoading(true);
    setError('');
    setScanMsg('');

    try {
      const isVisitor = cleaned.startsWith('VIS-');
      const res = await authRequest(
        'post',
        isVisitor
          ? '/security-guard/visitors/verify'
          : '/security-guard/access-passes/verify',
        isVisitor
          ? { visitor_pass_code: cleaned }
          : { pass_code: cleaned }
      );

      const raw = res.data;
      setResult(
        isVisitor
          ? {
              valid: raw.valid,
              status: raw.status,
              message: raw.message,
              pass_code: raw.visitor_pass_code,
              holder_name: raw.visitor_name,
              detail: raw.host_name ? `Host: ${raw.host_name}` : raw.purpose,
            }
          : {
              valid: raw.valid,
              status: raw.status,
              message: raw.message,
              pass_code: raw.pass_code,
              holder_name: raw.holder_name,
              detail: raw.department_or_flat || raw.holder_code,
            }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const recordEntryExit = async (method = 'qr_scan') => {
    const cleaned = (result?.pass_code || passCode).trim();
    if (cleaned.length < 4) return;

    setLoading(true);
    setError('');
    try {
      const res = await authRequest('post', '/security-guard/entry-exit/scan', {
        pass_code: cleaned,
        verification_method: method,
      });
      setScanMsg(res.data.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (!data) return;
    setScannerOpen(false);
    setPassCode(data);
    verifyCode(data);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>QR Verification</Text>
        <Text style={styles.subtitle}>
          Scan a member (ENT-...) or visitor (VIS-...) QR code or enter it
          manually.
        </Text>

        {scannerOpen ? (
          <View style={styles.cameraWrap}>
            <CameraView
              style={styles.camera}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcodeScanned}
            />
            <Pressable
              onPress={() => setScannerOpen(false)}
              style={styles.closeCamBtn}
            >
              <Text style={styles.closeCamText}>Close Camera</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={async () => {
              if (!permission?.granted) {
                const res = await requestPermission();
                if (!res.granted) {
                  setError('Camera permission is required to scan QR codes.');
                  return;
                }
              }
              setScannerOpen(true);
            }}
            style={styles.scanBtn}
          >
            <Text style={styles.scanBtnText}>Open QR Camera Scanner</Text>
          </Pressable>
        )}

        <View style={styles.card}>
          <Text style={styles.label}>Manual Pass Code</Text>
          <TextInput
            style={styles.input}
            placeholder="ENT-... or VIS-..."
            placeholderTextColor={COLORS.muted}
            autoCapitalize="none"
            value={passCode}
            onChangeText={(text) => {
              setPassCode(text);
              setError('');
            }}
          />

          <Pressable
            onPress={() => verifyCode(passCode)}
            disabled={loading}
            style={styles.verifyBtn}
          >
            {loading ? (
              <ActivityIndicator color="#111111" />
            ) : (
              <Text style={styles.verifyText}>Verify Pass</Text>
            )}
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {scanMsg ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{scanMsg}</Text>
          </View>
        ) : null}

        {result ? (
          <View
            style={[
              styles.card,
              {
                borderColor: result.valid ? COLORS.green : COLORS.red,
              },
            ]}
          >
            <Text
              style={{
                color: result.valid ? COLORS.green : COLORS.red,
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {result.valid ? 'ACCESS GRANTED' : 'ACCESS DENIED'} (
              {result.status?.toUpperCase()})
            </Text>
            <Text style={styles.resultMsg}>{result.message}</Text>
            {result.holder_name ? (
              <Text style={styles.resultHolder}>{result.holder_name}</Text>
            ) : null}
            {result.detail ? (
              <Text style={styles.resultDetail}>{result.detail}</Text>
            ) : null}

            {result.valid ? (
              <Pressable
                onPress={() => recordEntryExit('qr_scan')}
                disabled={loading}
                style={styles.recordBtn}
              >
                <Text style={styles.recordBtnText}>
                  Record Check-In / Check-Out
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 18, paddingBottom: 32 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: COLORS.muted, fontSize: 12.5, marginTop: 4, marginBottom: 16 },
  scanBtn: {
    backgroundColor: COLORS.yellow,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  scanBtnText: { color: '#111111', fontWeight: '800', fontSize: 14 },
  cameraWrap: {
    height: 280,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.yellow,
  },
  camera: { flex: 1 },
  closeCamBtn: {
    backgroundColor: 'rgba(13,13,15,0.85)',
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeCamText: { color: COLORS.yellow, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  label: { color: COLORS.muted, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.elevated,
    color: COLORS.text,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
  },
  verifyBtn: {
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.yellow,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  verifyText: { color: COLORS.yellow, fontWeight: '800', fontSize: 14 },
  resultMsg: { color: COLORS.text, fontSize: 12.5, marginTop: 6 },
  resultHolder: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 10 },
  resultDetail: { color: COLORS.muted, fontSize: 12.5, marginTop: 2 },
  recordBtn: {
    backgroundColor: COLORS.green,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  recordBtnText: { color: '#111111', fontWeight: '800', fontSize: 13.5 },
  errorBox: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: COLORS.red, fontSize: 12.5 },
  successBox: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  successText: { color: COLORS.green, fontSize: 13, fontWeight: '700' },
});
