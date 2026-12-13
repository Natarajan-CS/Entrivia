import { useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';

import api from '../../services/api';
import { C, gradientButton, gradientText } from '../../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_guard_token';

const cardSx = {
  bgcolor: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: '14px',
  p: { xs: 2.5, md: 3 },
};

const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: C.text,
    bgcolor: '#141417',
    borderRadius: '9px',
    fontSize: 13.5,
    '& fieldset': { borderColor: C.border },
    '&:hover fieldset': { borderColor: C.yellow },
    '&.Mui-focused fieldset': { borderColor: C.yellow },
  },
  '& .MuiInputLabel-root': { color: C.muted, fontSize: 13 },
  '& .MuiInputLabel-root.Mui-focused': { color: C.yellow },
};

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

export default function GuardQrVerification() {
  const [passCode, setPassCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [scanMessage, setScanMessage] = useState('');
  const [recording, setRecording] = useState(false);
  const [recentChecks, setRecentChecks] = useState([]);

  const handleRecordEntryExit = async () => {
    if (!result?.pass_code) return;
    setRecording(true);
    setError('');
    setScanMessage('');

    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const response = await api.post(
        '/security-guard/entry-exit/scan',
        {
          pass_code: result.pass_code,
          verification_method: 'qr_scan',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setScanMessage(response.data.message);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to record entry/exit. Please try again.'
      );
    } finally {
      setRecording(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setScanMessage('');
    const cleaned = passCode.trim();
    if (cleaned.length < 4) {
      setError('Please enter or scan a valid pass code (at least 4 characters).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const isVisitorPass = cleaned.startsWith('VIS-');

      const response = await api.post(
        isVisitorPass
          ? '/security-guard/visitors/verify'
          : '/security-guard/access-passes/verify',
        isVisitorPass
          ? { visitor_pass_code: cleaned }
          : { pass_code: cleaned },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const raw = response.data;
      const data = isVisitorPass
        ? {
            valid: raw.valid,
            status: raw.status,
            message: raw.message,
            pass_code: raw.visitor_pass_code,
            pass_type: 'visitor',
            holder_name: raw.visitor_name,
            holder_code: raw.visit_type === 'pre_registered' ? 'PRE-REG' : 'WALK-IN',
            department_or_flat: raw.host_name
              ? `Host: ${raw.host_name}${raw.host_detail ? ` (${raw.host_detail})` : ''}`
              : null,
            organization_name: raw.organization_name,
            expires_at: raw.valid_until,
            verified_at: raw.verified_at,
          }
        : raw;

      setResult(data);
      setRecentChecks((prev) => [data, ...prev].slice(0, 6));
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to verify pass code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          sx={{
            color: C.yellow,
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.13em',
            textTransform: 'uppercase',
            mb: 1,
          }}
        >
          Security Desk
        </Typography>

        <Typography
          component="h1"
          sx={{
            color: C.text,
            fontSize: { xs: 24, sm: 28, md: 32 },
            fontWeight: 750,
            letterSpacing: '-0.045em',
          }}
        >
          QR Verification
          <Box component="span" sx={gradientText}>
            .
          </Box>
        </Typography>

        <Typography
          sx={{
            color: C.muted,
            fontSize: 12.5,
            lineHeight: 1.7,
            mt: 0.8,
          }}
        >
          Enter or scan a member&apos;s digital QR pass code to verify active
          access within your organization.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: 'minmax(0, 1fr) minmax(0, 1fr)',
          },
          gap: 2.5,
        }}
      >
        {/* Verification Form */}
        <Box sx={cardSx}>
          <Stack
            direction="row"
            spacing={1.2}
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <QrCodeScannerOutlinedIcon sx={{ color: C.yellow }} />
            <Typography sx={{ fontSize: 15.5, fontWeight: 750 }}>
              Verify Access Pass
            </Typography>
          </Stack>

          <Box component="form" onSubmit={handleVerify}>
            <Stack spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Pass Code"
                placeholder="Paste or scan pass code (e.g. ENT-...)"
                value={passCode}
                onChange={(event) => {
                  setPassCode(event.target.value);
                  setError('');
                }}
                sx={inputSx}
              />

              {error && (
                <Alert severity="error" onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              <Stack direction="row" spacing={1.2}>
                <Button
                  type="submit"
                  fullWidth
                  disabled={loading}
                  sx={{
                    ...gradientButton,
                    py: 1.2,
                    fontSize: 13,
                  }}
                >
                  {loading ? (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CircularProgress size={16} color="inherit" />
                      <span>Verifying...</span>
                    </Stack>
                  ) : (
                    'Verify Pass'
                  )}
                </Button>

                <Button
                  type="button"
                  onClick={() => {
                    setPassCode('');
                    setResult(null);
                    setError('');
                  }}
                  sx={{
                    color: C.muted,
                    textTransform: 'none',
                    border: `1px solid ${C.border}`,
                    borderRadius: '10px',
                    px: 2.2,
                  }}
                >
                  Clear
                </Button>
              </Stack>
            </Stack>
          </Box>
        </Box>

        {/* Verification Result */}
        <Box sx={cardSx}>
          <Typography sx={{ fontSize: 15.5, fontWeight: 750, mb: 2 }}>
            Verification Result
          </Typography>

          {result ? (
            <Stack spacing={2}>
              <Alert
                severity={result.valid ? 'success' : 'error'}
                icon={
                  result.valid ? (
                    <CheckCircleOutlinedIcon />
                  ) : (
                    <CancelOutlinedIcon />
                  )
                }
                sx={{
                  borderRadius: '10px',
                  fontWeight: 600,
                }}
              >
                {result.valid ? 'ACCESS GRANTED — ' : 'ACCESS DENIED — '}
                {result.message}
              </Alert>

              <Stack spacing={1.2}>
                {[
                  ['Status', result.status?.toUpperCase()],
                  ['Holder Name', result.holder_name],
                  [
                    'Member Type',
                    result.pass_type
                      ? result.pass_type.toUpperCase()
                      : null,
                  ],
                  ['Member Code', result.holder_code],
                  ['Department / Flat', result.department_or_flat],
                  ['Organization', result.organization_name],
                  ['Expires At', formatDate(result.expires_at)],
                  ['Verified At', formatDate(result.verified_at)],
                ].map(([label, value]) => (
                  <Stack
                    key={label}
                    direction="row"
                    justifyContent="space-between"
                    spacing={2}
                  >
                    <Typography sx={{ fontSize: 12, color: C.muted }}>
                      {label}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: 12,
                        fontWeight: 650,
                        textAlign: 'right',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {value || '—'}
                    </Typography>
                  </Stack>
                ))}
              </Stack>

              {scanMessage && (
                <Alert severity="info" sx={{ borderRadius: '10px' }}>
                  {scanMessage}
                </Alert>
              )}

              {result.valid && (
                <Button
                  fullWidth
                  disabled={recording}
                  onClick={handleRecordEntryExit}
                  sx={{
                    ...gradientButton,
                    py: 1.1,
                    fontSize: 12.5,
                    mt: 1,
                  }}
                >
                  {recording ? 'Recording...' : 'Record Entry / Exit Now'}
                </Button>
              )}
            </Stack>
          ) : (
            <Box
              sx={{
                minHeight: 190,
                borderRadius: '10px',
                border: `1px dashed ${C.border}`,
                display: 'grid',
                placeItems: 'center',
                textAlign: 'center',
                p: 2,
              }}
            >
              <Typography sx={{ fontSize: 12.5, color: C.muted }}>
                Enter a pass code and click &ldquo;Verify Pass&rdquo; to
                inspect pass validity and holder details.
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Recent Session Verifications */}
      {recentChecks.length > 0 && (
        <Box sx={cardSx}>
          <Typography sx={{ fontSize: 14.5, fontWeight: 750, mb: 1.5 }}>
            Recent Verifications (This Session)
          </Typography>
          <Divider sx={{ borderColor: C.border, mb: 2 }} />
          <Stack spacing={1.2}>
            {recentChecks.map((item, idx) => (
              <Paper
                key={`${item.pass_code}-${idx}`}
                sx={{
                  p: 1.6,
                  bgcolor: C.background,
                  border: `1px solid ${C.border}`,
                  borderRadius: '10px',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                >
                  <Box>
                    <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                      {item.holder_name || item.pass_code}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: C.muted }}>
                      {item.pass_code} · {formatDate(item.verified_at)}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    label={item.valid ? 'VALID' : item.status.toUpperCase()}
                    sx={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      bgcolor: item.valid
                        ? 'rgba(34,197,94,0.12)'
                        : 'rgba(248,113,113,0.12)',
                      color: item.valid ? '#22C55E' : '#F87171',
                    }}
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
