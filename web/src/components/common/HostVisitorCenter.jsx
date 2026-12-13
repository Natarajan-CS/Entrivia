import { useCallback, useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import api from '../../services/api';
import { C, gradientButton, gradientText } from '../../theme/entriviaTheme';

const VALIDITY_OPTIONS = [
  { label: '6 Hours', value: 6 },
  { label: '12 Hours', value: 12 },
  { label: '24 Hours', value: 24 },
  { label: '48 Hours', value: 48 },
  { label: '7 Days', value: 168 },
];

const emptyForm = {
  visitor_name: '',
  visitor_phone: '',
  visitor_email: '',
  purpose: '',
  expected_at: '',
  valid_hours: 24,
};

const cardSx = {
  bgcolor: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: '14px',
  p: { xs: 2, md: 2.5 },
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
  '& .MuiFormHelperText-root': { color: C.muted },
  '& .MuiSelect-icon': { color: C.muted },
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || 'Invalid input').join(', ');
  }
  if (!error.response) return 'Unable to connect to the backend.';
  return 'Something went wrong. Please try again.';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function VisitorStatusChip({ status }) {
  const map = {
    pending: {
      label: 'Pending Approval',
      bgcolor: 'rgba(255,226,89,0.12)',
      color: C.yellow,
    },
    approved: {
      label: 'Approved',
      bgcolor: 'rgba(34,197,94,0.12)',
      color: '#22C55E',
    },
    rejected: {
      label: 'Rejected',
      bgcolor: 'rgba(248,113,113,0.12)',
      color: '#F87171',
    },
    checked_in: {
      label: 'Checked In',
      bgcolor: 'rgba(56,189,248,0.12)',
      color: '#38BDF8',
    },
    checked_out: {
      label: 'Checked Out',
      bgcolor: 'rgba(181,181,188,0.14)',
      color: C.muted,
    },
    cancelled: {
      label: 'Cancelled',
      bgcolor: 'rgba(255,106,0,0.12)',
      color: C.orange,
    },
    expired: {
      label: 'Expired',
      bgcolor: 'rgba(255,154,50,0.12)',
      color: '#FF9A32',
    },
  };

  const style = map[status] || {
    label: status || 'Unknown',
    bgcolor: 'rgba(255,255,255,0.08)',
    color: C.muted,
  };

  return (
    <Chip
      size="small"
      label={style.label}
      sx={{
        height: 24,
        fontSize: 11,
        fontWeight: 700,
        bgcolor: style.bgcolor,
        color: style.color,
      }}
    />
  );
}

export default function HostVisitorCenter({
  tokenKey,
  workspaceLabel = 'Workspace',
  title = 'Visitors',
  description = 'Pre-register guests, approve walk-in visitors, and manage visitor QR passes.',
  autoOpenPreRegister = false,
}) {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [dialog, setDialog] = useState(autoOpenPreRegister ? 'add' : '');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [rejectReason, setRejectReason] = useState('');
  const [copied, setCopied] = useState(false);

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

  const fetchVisitors = useCallback(async () => {
    const response = await request('get', '/visitors/me');
    return response.data;
  }, [request]);

  const loadVisitors = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchVisitors();
      setVisitors(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchVisitors]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchVisitors();
        if (!cancelled) {
          setVisitors(data);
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
  }, [fetchVisitors]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
    setRejectReason('');
    setDialogError('');
    setCopied(false);
  };

  const handlePreRegister = async (event) => {
    event.preventDefault();
    setDialogError('');
    setError('');
    setSuccess('');

    if (form.visitor_name.trim().length < 2) {
      setDialogError('Visitor name must be at least 2 characters.');
      return;
    }

    if (form.visitor_phone.trim().length < 5) {
      setDialogError('Please enter a valid phone number.');
      return;
    }

    if (form.purpose.trim().length < 2) {
      setDialogError('Please enter the visit purpose.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        visitor_name: form.visitor_name.trim(),
        visitor_phone: form.visitor_phone.trim(),
        visitor_email: form.visitor_email.trim() || null,
        purpose: form.purpose.trim(),
        expected_at: form.expected_at
          ? new Date(form.expected_at).toISOString()
          : null,
        valid_hours: Number(form.valid_hours) || 24,
      };

      const response = await request(
        'post',
        '/visitors/pre-register',
        payload
      );

      setSuccess(
        `Visitor ${response.data.visitor_name} pre-registered. Pass code: ${response.data.visitor_pass_code}`
      );
      setForm(emptyForm);
      setSelected(response.data);
      setDialog('qr');
      await loadVisitors();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (visitor) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await request(
        'post',
        `/visitors/${visitor.visitor_id}/approve`,
        { valid_hours: 12 }
      );
      setSuccess(
        `Approved ${visitor.visitor_name}. Pass code: ${response.data.visitor_pass_code}`
      );
      await loadVisitors();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setSaving(true);
    setDialogError('');
    setError('');
    setSuccess('');

    try {
      await request(
        'post',
        `/visitors/${selected.visitor_id}/reject`,
        { reason: rejectReason.trim() || null }
      );
      setSuccess(`Declined visitor ${selected.visitor_name}.`);
      closeDialog();
      await loadVisitors();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (visitor) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await request('post', `/visitors/${visitor.visitor_id}/cancel`);
      setSuccess(`Cancelled visit for ${visitor.visitor_name}.`);
      await loadVisitors();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Unable to copy visitor pass code.');
    }
  };

  const filteredVisitors = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return visitors.filter((visitor) => {
      const matchesSearch =
        !keyword ||
        [
          visitor.visitor_name,
          visitor.visitor_phone,
          visitor.visitor_email,
          visitor.purpose,
          visitor.visitor_pass_code,
        ].some((value) =>
          String(value || '').toLowerCase().includes(keyword)
        );

      const matchesStatus =
        statusFilter === 'all' || visitor.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [visitors, search, statusFilter]);

  const pendingCount = visitors.filter((v) => v.status === 'pending').length;
  const approvedCount = visitors.filter((v) => v.status === 'approved').length;

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
      >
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
            {title}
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
            {description}
          </Typography>
        </Box>

        <Button
          startIcon={<AddOutlinedIcon />}
          onClick={() => {
            setForm(emptyForm);
            setDialogError('');
            setDialog('add');
          }}
          sx={{
            ...gradientButton,
            px: 2.5,
            py: 1.1,
            fontSize: 12.5,
            flexShrink: 0,
          }}
        >
          Pre-Register Visitor
        </Button>
      </Stack>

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

      {/* Summary Cards */}
      <Grid container spacing={2}>
        {[
          ['Total Visitors', visitors.length],
          ['Pending Approval', pendingCount],
          ['Approved Passes', approvedCount],
        ].map(([label, value]) => (
          <Grid key={label} size={{ xs: 12, sm: 4 }}>
            <Paper sx={cardSx}>
              <Typography sx={{ fontSize: 11.5, color: C.muted }}>
                {label}
              </Typography>
              <Typography
                sx={{
                  fontSize: 27,
                  fontWeight: 800,
                  mt: 0.8,
                  color: C.yellow,
                }}
              >
                {value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Main List */}
      <Box sx={cardSx}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by visitor name, phone, purpose, or pass code..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ ...inputSx, minWidth: { md: 300 }, flexGrow: 1 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ color: C.muted }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Stack direction="row" spacing={1.2} alignItems="center">
            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 160 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="pending">Pending Approval</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="checked_in">Checked In</MenuItem>
              <MenuItem value="checked_out">Checked Out</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
              <MenuItem value="expired">Expired</MenuItem>
            </TextField>

            <Tooltip title="Refresh visitors">
              <IconButton onClick={loadVisitors} sx={{ color: C.yellow }}>
                <RefreshOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: C.yellow }} />
          </Box>
        ) : filteredVisitors.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <PeopleOutlinedIcon sx={{ fontSize: 45, color: C.muted }} />
            <Typography sx={{ fontSize: 13, color: C.muted }}>
              {visitors.length === 0
                ? 'No visitors yet. Pre-register a guest to generate a visitor QR pass.'
                : 'No visitors match your search or filter.'}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredVisitors.map((visitor) => (
              <Paper
                key={visitor.visitor_id}
                sx={{
                  p: 2,
                  bgcolor: '#252529',
                  border: `1px solid ${C.border}`,
                  borderRadius: '11px',
                }}
              >
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  alignItems={{ xs: 'stretch', md: 'center' }}
                  spacing={2}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    sx={{ flex: 1, minWidth: 0 }}
                  >
                    <Avatar
                      sx={{
                        bgcolor: 'rgba(255,226,89,0.12)',
                        color: C.yellow,
                        fontWeight: 800,
                      }}
                    >
                      {visitor.visitor_name?.charAt(0)?.toUpperCase() || 'V'}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <Typography sx={{ fontSize: 14, fontWeight: 800 }}>
                          {visitor.visitor_name}
                        </Typography>

                        <Chip
                          size="small"
                          label={
                            visitor.visit_type === 'pre_registered'
                              ? 'Pre-Registered'
                              : 'Walk-In'
                          }
                          sx={{
                            height: 20,
                            fontSize: 10,
                            fontWeight: 700,
                            bgcolor: 'rgba(255,255,255,0.06)',
                            color: C.muted,
                          }}
                        />
                      </Stack>

                      <Typography
                        sx={{ fontSize: 11.5, color: C.muted, mt: 0.3 }}
                      >
                        {visitor.purpose} · {visitor.visitor_phone}
                      </Typography>

                      <Typography
                        sx={{ fontSize: 10.5, color: C.muted, mt: 0.4 }}
                      >
                        {visitor.visitor_pass_code
                          ? `Pass: ${visitor.visitor_pass_code} · `
                          : ''}
                        Created: {formatDate(visitor.created_at)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent={{ xs: 'space-between', md: 'flex-end' }}
                    spacing={0.8}
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <VisitorStatusChip status={visitor.status} />

                    {visitor.status === 'pending' && (
                      <>
                        <Tooltip title="Approve Walk-In">
                          <IconButton
                            size="small"
                            disabled={saving}
                            onClick={() => handleApprove(visitor)}
                            sx={{ color: '#22C55E' }}
                          >
                            <CheckCircleOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Reject Walk-In">
                          <IconButton
                            size="small"
                            disabled={saving}
                            onClick={() => {
                              setSelected(visitor);
                              setRejectReason('');
                              setDialogError('');
                              setDialog('reject');
                            }}
                            sx={{ color: '#F87171' }}
                          >
                            <CancelOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}

                    {visitor.status === 'approved' &&
                      visitor.visitor_pass_code && (
                        <Tooltip title="Show Visitor QR Pass">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelected(visitor);
                              setCopied(false);
                              setDialog('qr');
                            }}
                            sx={{ color: C.yellow }}
                          >
                            <QrCode2RoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                    {(visitor.status === 'pending' ||
                      visitor.status === 'approved') && (
                      <Tooltip title="Cancel Visit">
                        <IconButton
                          size="small"
                          disabled={saving}
                          onClick={() => handleCancel(visitor)}
                          sx={{ color: C.orange }}
                        >
                          <CloseOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelected(visitor);
                          setDialog('view');
                        }}
                        sx={{ color: C.muted }}
                      >
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>

      {/* Pre-Register Visitor Dialog */}
      <Dialog
        open={dialog === 'add'}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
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
        <Box component="form" onSubmit={handlePreRegister}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Pre-Register Visitor
          </DialogTitle>

          <DialogContent>
            {dialogError && (
              <Alert severity="error" sx={{ mb: 2, mt: 0.5 }}>
                {dialogError}
              </Alert>
            )}

            <Grid container spacing={2} sx={{ pt: 1 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Visitor Name"
                  value={form.visitor_name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, visitor_name: e.target.value }))
                  }
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Phone Number"
                  value={form.visitor_phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, visitor_phone: e.target.value }))
                  }
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="email"
                  label="Visitor Email (optional)"
                  value={form.visitor_email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, visitor_email: e.target.value }))
                  }
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Purpose of Visit"
                  placeholder="e.g. Guest visit, Client meeting, Delivery"
                  value={form.purpose}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, purpose: e.target.value }))
                  }
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="datetime-local"
                  label="Expected Arrival (optional)"
                  slotProps={{ inputLabel: { shrink: true } }}
                  value={form.expected_at}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, expected_at: e.target.value }))
                  }
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  select
                  size="small"
                  label="Pass Validity"
                  value={form.valid_hours}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      valid_hours: Number(e.target.value),
                    }))
                  }
                  sx={inputSx}
                >
                  {VALIDITY_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions sx={{ p: 2.5 }}>
            <Button
              onClick={closeDialog}
              disabled={saving}
              sx={{ color: C.muted, textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              sx={{ ...gradientButton, px: 2.5 }}
            >
              {saving ? 'Generating...' : 'Generate Visitor Pass'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* QR Pass Dialog */}
      <Dialog
        open={dialog === 'qr'}
        onClose={closeDialog}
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
          Visitor QR Pass
          <IconButton
            onClick={closeDialog}
            sx={{ float: 'right', color: C.muted }}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {selected && (
            <Stack alignItems="center" spacing={2} sx={{ textAlign: 'center' }}>
              <Typography sx={{ fontSize: 15, fontWeight: 800 }}>
                {selected.visitor_name}
              </Typography>
              <Typography sx={{ fontSize: 12, color: C.muted }}>
                {selected.purpose} · Valid until{' '}
                {formatDate(selected.valid_until)}
              </Typography>

              {selected.visitor_pass_code && (
                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#FFFFFF',
                    borderRadius: '12px',
                  }}
                >
                  <QRCodeSVG
                    value={selected.visitor_pass_code}
                    size={190}
                    level="M"
                  />
                </Box>
              )}

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{
                  px: 1.6,
                  py: 0.8,
                  borderRadius: '9px',
                  bgcolor: C.background,
                  border: `1px solid ${C.border}`,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: C.yellow,
                    fontWeight: 700,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {selected.visitor_pass_code}
                </Typography>

                <IconButton
                  size="small"
                  onClick={() => handleCopyCode(selected.visitor_pass_code)}
                  sx={{ color: copied ? '#22C55E' : C.muted }}
                >
                  {copied ? (
                    <CheckOutlinedIcon fontSize="small" />
                  ) : (
                    <ContentCopyOutlinedIcon fontSize="small" />
                  )}
                </IconButton>
              </Stack>
            </Stack>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        open={dialog === 'reject'}
        onClose={closeDialog}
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
        <DialogTitle sx={{ fontWeight: 800 }}>Decline Visitor</DialogTitle>
        <DialogContent>
          {dialogError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {dialogError}
            </Alert>
          )}
          <Typography sx={{ fontSize: 12.5, color: C.muted, mb: 2 }}>
            Decline walk-in visitor <strong>{selected?.visitor_name}</strong>?
          </Typography>
          <TextField
            fullWidth
            size="small"
            label="Reason (optional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            sx={inputSx}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button
            onClick={closeDialog}
            disabled={saving}
            sx={{ color: C.muted, textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleReject}
            disabled={saving}
            sx={{
              bgcolor: '#EF4444',
              color: '#FFFFFF',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '8px',
            }}
          >
            {saving ? 'Declining...' : 'Decline'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog
        open={dialog === 'view'}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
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
          Visitor Details
          <IconButton
            onClick={closeDialog}
            sx={{ float: 'right', color: C.muted }}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {selected && (
            <Stack spacing={1.5}>
              {[
                ['Visitor Name', selected.visitor_name],
                ['Phone', selected.visitor_phone],
                ['Email', selected.visitor_email],
                ['Purpose', selected.purpose],
                [
                  'Visit Type',
                  selected.visit_type === 'pre_registered'
                    ? 'Pre-Registered'
                    : 'Walk-In',
                ],
                ['Status', selected.status],
                ['Visitor Pass Code', selected.visitor_pass_code],
                ['Expected At', formatDate(selected.expected_at)],
                ['Valid Until', formatDate(selected.valid_until)],
                ['Rejection Reason', selected.rejection_reason],
                ['Created At', formatDate(selected.created_at)],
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
              <Divider sx={{ borderColor: C.border, my: 1 }} />
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
