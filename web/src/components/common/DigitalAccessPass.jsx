import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import api from '../../services/api';
import { C, gradientButton, gradientText } from '../../theme/entriviaTheme';

const VALIDITY_OPTIONS = [
  { label: '12 Hours', value: 12 },
  { label: '24 Hours (Recommended)', value: 24 },
  { label: '7 Days', value: 168 },
  { label: '30 Days', value: 720 },
];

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
    fontSize: 13,
    '& fieldset': { borderColor: C.border },
    '&:hover fieldset': { borderColor: C.yellow },
    '&.Mui-focused fieldset': { borderColor: C.yellow },
  },
  '& .MuiInputLabel-root': { color: C.muted, fontSize: 13 },
  '& .MuiInputLabel-root.Mui-focused': { color: C.yellow },
  '& .MuiSelect-icon': { color: C.muted },
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || 'Invalid input').join(', ');
  }
  if (!error.response) {
    return 'Unable to connect to the backend.';
  }
  return 'Something went wrong. Please try again.';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function StatusChip({ status }) {
  const styles = {
    active: {
      label: 'Active Pass',
      bgcolor: 'rgba(34,197,94,0.12)',
      color: '#22C55E',
    },
    revoked: {
      label: 'Revoked',
      bgcolor: 'rgba(248,113,113,0.12)',
      color: '#F87171',
    },
    expired: {
      label: 'Expired',
      bgcolor: 'rgba(255,154,50,0.12)',
      color: '#FF9A32',
    },
  }[status] || {
    label: status || 'Unknown',
    bgcolor: 'rgba(255,255,255,0.08)',
    color: C.muted,
  };

  return (
    <Chip
      size="small"
      icon={
        <ShieldOutlinedIcon
          sx={{ fontSize: '15px !important', color: 'inherit !important' }}
        />
      }
      label={styles.label}
      sx={{
        height: 26,
        fontSize: 11,
        fontWeight: 700,
        bgcolor: styles.bgcolor,
        color: styles.color,
      }}
    />
  );
}

export default function DigitalAccessPass({
  tokenKey,
  workspaceLabel = 'Workspace',
}) {
  const [passData, setPassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [expiresInHours, setExpiresInHours] = useState(24);
  const [copied, setCopied] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');

  const request = useCallback(
    (method, url, data) => {
      const token = sessionStorage.getItem(tokenKey);
      return api({
        method,
        url,
        data,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    },
    [tokenKey]
  );

  const fetchCurrentPass = useCallback(async () => {
    try {
      const response = await request('get', '/access-passes/me');
      return response.data;
    } catch (err) {
      if (err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  }, [request]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchCurrentPass();
        if (!cancelled) {
          setPassData(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [fetchCurrentPass]);

  const handleGenerate = async () => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await request('post', '/access-passes/me/generate', {
        expires_in_hours: expiresInHours,
      });
      setPassData(response.data);
      setSuccess('New digital QR access pass generated.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevoke = async () => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await request('post', '/access-passes/me/revoke', {
        reason: revokeReason.trim() || null,
      });
      setPassData(response.data);
      setRevokeOpen(false);
      setRevokeReason('');
      setSuccess('Digital access pass revoked.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!passData?.pass_code) return;
    try {
      await navigator.clipboard.writeText(passData.pass_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Unable to copy pass code automatically.');
    }
  };

  return (
    <Stack spacing={3}>
      {/* Heading */}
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
          {workspaceLabel}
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
          Digital Access Pass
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
          Generate and present your personal QR pass for security guard
          verification at the gate.
        </Typography>
      </Box>

      {success && (
        <Alert severity="success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ ...cardSx, py: 8, textAlign: 'center' }}>
          <CircularProgress sx={{ color: C.yellow }} />
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              lg: 'minmax(0, 1.05fr) minmax(0, 1fr)',
            },
            gap: 2.5,
          }}
        >
          {/* QR Pass Card */}
          <Box
            sx={{
              ...cardSx,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              minHeight: 370,
            }}
          >
            {passData ? (
              <>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{ mb: 2.5 }}
                >
                  <StatusChip status={passData.status} />
                </Stack>

                {passData.status === 'active' ? (
                  <Box
                    sx={{
                      p: 2.2,
                      bgcolor: '#FFFFFF',
                      borderRadius: '14px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
                      mb: 2.5,
                    }}
                  >
                    <QRCodeSVG
                      value={passData.pass_code}
                      size={200}
                      level="M"
                    />
                  </Box>
                ) : (
                  <Box
                    sx={{
                      width: 210,
                      height: 210,
                      borderRadius: '14px',
                      border: `1px dashed ${C.border}`,
                      bgcolor: C.background,
                      display: 'grid',
                      placeItems: 'center',
                      p: 2,
                      mb: 2.5,
                    }}
                  >
                    <Stack spacing={1} alignItems="center">
                      <QrCode2RoundedIcon
                        sx={{ fontSize: 52, color: C.muted, opacity: 0.45 }}
                      />
                      <Typography sx={{ fontSize: 12, color: C.muted }}>
                        This pass is {passData.status}. Generate a new pass to
                        get an active QR code.
                      </Typography>
                    </Stack>
                  </Box>
                )}

                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{
                    px: 1.8,
                    py: 0.9,
                    borderRadius: '9px',
                    bgcolor: C.background,
                    border: `1px solid ${C.border}`,
                    maxWidth: '100%',
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: 'monospace',
                      fontSize: 12.5,
                      color: C.yellow,
                      fontWeight: 700,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {passData.pass_code}
                  </Typography>

                  <Tooltip title={copied ? 'Copied!' : 'Copy pass code'}>
                    <Box
                      component="button"
                      type="button"
                      onClick={handleCopy}
                      sx={{
                        border: 'none',
                        bgcolor: 'transparent',
                        color: copied ? '#22C55E' : C.muted,
                        cursor: 'pointer',
                        display: 'flex',
                        p: 0.3,
                      }}
                    >
                      {copied ? (
                        <CheckOutlinedIcon fontSize="small" />
                      ) : (
                        <ContentCopyOutlinedIcon fontSize="small" />
                      )}
                    </Box>
                  </Tooltip>
                </Stack>
              </>
            ) : (
              <Stack spacing={2} alignItems="center" sx={{ maxWidth: 340 }}>
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    borderRadius: '18px',
                    bgcolor: 'rgba(255,226,89,0.08)',
                    border: `1px solid ${C.border}`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <QrCode2RoundedIcon
                    sx={{ fontSize: 42, color: C.yellow }}
                  />
                </Box>

                <Typography sx={{ fontSize: 17, fontWeight: 750 }}>
                  No Access Pass Yet
                </Typography>

                <Typography
                  sx={{ fontSize: 12.5, color: C.muted, lineHeight: 1.7 }}
                >
                  Generate your unique digital QR pass to verify your identity
                  at the gate.
                </Typography>
              </Stack>
            )}
          </Box>

          {/* Controls & Details Card */}
          <Box sx={cardSx}>
            <Typography sx={{ fontSize: 16, fontWeight: 750, mb: 0.5 }}>
              Pass Controls &amp; Details
            </Typography>
            <Typography sx={{ fontSize: 12, color: C.muted, mb: 2.5 }}>
              Generating a new pass automatically revokes any previous active
              pass.
            </Typography>

            <Stack spacing={2}>
              <TextField
                select
                size="small"
                label="Pass Validity Duration"
                value={expiresInHours}
                onChange={(event) =>
                  setExpiresInHours(Number(event.target.value))
                }
                sx={inputSx}
              >
                {VALIDITY_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                <Button
                  fullWidth
                  onClick={handleGenerate}
                  disabled={actionLoading}
                  startIcon={<RefreshRoundedIcon />}
                  sx={{
                    ...gradientButton,
                    py: 1.2,
                    fontSize: 12.5,
                  }}
                >
                  {actionLoading
                    ? 'Processing...'
                    : passData
                      ? 'Regenerate QR Pass'
                      : 'Generate QR Pass'}
                </Button>

                {passData?.status === 'active' && (
                  <Button
                    fullWidth
                    onClick={() => setRevokeOpen(true)}
                    disabled={actionLoading}
                    startIcon={<BlockOutlinedIcon />}
                    sx={{
                      py: 1.2,
                      fontSize: 12.5,
                      fontWeight: 650,
                      textTransform: 'none',
                      borderRadius: '10px',
                      color: '#F87171',
                      border: '1px solid rgba(248,113,113,0.3)',
                      '&:hover': {
                        bgcolor: 'rgba(248,113,113,0.08)',
                      },
                    }}
                  >
                    Revoke Pass
                  </Button>
                )}
              </Stack>
            </Stack>

            {passData && (
              <>
                <Divider sx={{ borderColor: C.border, my: 2.5 }} />

                <Stack spacing={1.5}>
                  {[
                    ['Holder Name', passData.holder_name],
                    ['Member Code', passData.holder_code],
                    ['Department / Flat', passData.department_or_flat],
                    ['Organization', passData.organization_name],
                    ['Issued At', formatDate(passData.issued_at)],
                    ['Expires At', formatDate(passData.expires_at)],
                    ...(passData.revoked_at
                      ? [
                          ['Revoked At', formatDate(passData.revoked_at)],
                          [
                            'Revocation Reason',
                            passData.revocation_reason || '—',
                          ],
                        ]
                      : []),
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
              </>
            )}
          </Box>
        </Box>
      )}

      {/* Revoke Confirmation Dialog */}
      <Dialog
        open={revokeOpen}
        onClose={() => !actionLoading && setRevokeOpen(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            sx: {
              bgcolor: C.surface,
              color: C.text,
              border: `1px solid ${C.border}`,
              borderRadius: '14px',
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Revoke Access Pass
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 12.5, color: C.muted, mb: 2 }}>
            Revoking this pass immediately blocks it from passing security guard
            verification.
          </Typography>

          <TextField
            fullWidth
            size="small"
            label="Reason (optional)"
            placeholder="e.g. Lost phone or regenerating pass"
            value={revokeReason}
            onChange={(event) => setRevokeReason(event.target.value)}
            sx={inputSx}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            onClick={() => setRevokeOpen(false)}
            disabled={actionLoading}
            sx={{ color: C.muted, textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRevoke}
            disabled={actionLoading}
            sx={{
              bgcolor: '#EF4444',
              color: '#FFFFFF',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '8px',
              '&:hover': { bgcolor: '#DC2626' },
            }}
          >
            {actionLoading ? 'Revoking...' : 'Confirm Revoke'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
