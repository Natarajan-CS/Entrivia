import { useCallback, useEffect, useMemo, useState } from 'react';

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
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import api from '../../services/api';
import { C, gradientButton, gradientText } from '../../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_guard_token';

const emptyForm = {
  visitor_name: '',
  visitor_phone: '',
  visitor_email: '',
  purpose: '',
  host_user_id: '',
  valid_hours: 12,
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

export default function GuardWalkInVisitors() {
  const [visitors, setVisitors] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [dialog, setDialog] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const request = useCallback((method, url, data) => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return api({
      method,
      url,
      data,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }, []);

  const fetchData = useCallback(async () => {
    const [visitorsRes, hostsRes] = await Promise.all([
      request('get', '/security-guard/visitors'),
      request('get', '/visitors/hosts'),
    ]);
    return {
      visitors: visitorsRes.data,
      hosts: hostsRes.data,
    };
  }, [request]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchData();
      setVisitors(data.visitors);
      setHosts(data.hosts);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchData();
        if (!cancelled) {
          setVisitors(data.visitors);
          setHosts(data.hosts);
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
  }, [fetchData]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
    setDialogError('');
  };

  const handleRegisterWalkIn = async (event) => {
    event.preventDefault();
    setDialogError('');
    setError('');
    setSuccess('');

    if (!form.host_user_id) {
      setDialogError('Please select a host.');
      return;
    }

    setSaving(true);

    try {
      const response = await request(
        'post',
        '/security-guard/visitors/walk-in',
        {
          visitor_name: form.visitor_name.trim(),
          visitor_phone: form.visitor_phone.trim(),
          visitor_email: form.visitor_email.trim() || null,
          purpose: form.purpose.trim(),
          host_user_id: form.host_user_id,
          valid_hours: Number(form.valid_hours) || 12,
        }
      );

      setSuccess(
        `Walk-in visitor ${response.data.visitor_name} registered and awaiting approval from ${response.data.host_name}.`
      );
      closeDialog();
      await loadData();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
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
          visitor.host_name,
          visitor.host_detail,
          visitor.purpose,
          visitor.visitor_pass_code,
        ].some((val) => String(val || '').toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === 'all' || visitor.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [visitors, search, statusFilter]);

  return (
    <Stack spacing={3}>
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
            Walk-In &amp; Expected Visitors
            <Box component="span" sx={gradientText}>
              .
            </Box>
          </Typography>

          <Typography
            sx={{ color: C.muted, fontSize: 12.5, lineHeight: 1.7, mt: 0.8 }}
          >
            Register walk-in visitors, select their host, and track approval
            status at the gate.
          </Typography>
        </Box>

        <Button
          startIcon={<AddOutlinedIcon />}
          disabled={hosts.length === 0}
          onClick={() => {
            setForm({
              ...emptyForm,
              host_user_id: hosts[0]?.user_id || '',
            });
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
          Register Walk-In
        </Button>
      </Stack>

      {!loading && hosts.length === 0 && (
        <Alert severity="info">
          No active employees or residents are available as hosts yet.
        </Alert>
      )}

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

      <Box sx={cardSx}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by visitor, host, flat/department, or pass code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ ...inputSx, minWidth: 160 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="checked_in">Checked In</MenuItem>
              <MenuItem value="checked_out">Checked Out</MenuItem>
            </TextField>

            <Tooltip title="Refresh visitors">
              <IconButton onClick={loadData} sx={{ color: C.yellow }}>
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
            <HowToRegOutlinedIcon sx={{ fontSize: 45, color: C.muted }} />
            <Typography sx={{ fontSize: 13, color: C.muted }}>
              No visitors found.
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
                      <Typography sx={{ fontSize: 14, fontWeight: 800 }}>
                        {visitor.visitor_name} · {visitor.visitor_phone}
                      </Typography>

                      <Typography sx={{ fontSize: 11.5, color: C.muted }}>
                        Host: {visitor.host_name}
                        {visitor.host_detail ? ` (${visitor.host_detail})` : ''}
                        {' · '}
                        {visitor.purpose}
                      </Typography>

                      <Typography sx={{ fontSize: 10.5, color: C.muted, mt: 0.4 }}>
                        {visitor.visit_type === 'pre_registered'
                          ? 'Pre-Registered'
                          : 'Walk-In'}
                        {visitor.visitor_pass_code
                          ? ` · Pass: ${visitor.visitor_pass_code}`
                          : ''}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent={{ xs: 'space-between', md: 'flex-end' }}
                    spacing={1}
                  >
                    <Chip
                      size="small"
                      label={visitor.status.toUpperCase()}
                      sx={{
                        height: 24,
                        fontSize: 10.5,
                        fontWeight: 700,
                        bgcolor:
                          visitor.status === 'approved'
                            ? 'rgba(34,197,94,0.12)'
                            : visitor.status === 'pending'
                              ? 'rgba(255,226,89,0.12)'
                              : 'rgba(248,113,113,0.12)',
                        color:
                          visitor.status === 'approved'
                            ? '#22C55E'
                            : visitor.status === 'pending'
                              ? C.yellow
                              : '#F87171',
                      }}
                    />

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

      {/* Register Walk-In Dialog */}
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
        <Box component="form" onSubmit={handleRegisterWalkIn}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Register Walk-In Visitor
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
                  required
                  select
                  size="small"
                  label="Select Host"
                  value={form.host_user_id}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, host_user_id: e.target.value }))
                  }
                  sx={inputSx}
                >
                  {hosts.map((host) => (
                    <MenuItem key={host.user_id} value={host.user_id}>
                      {host.full_name} ({host.code})
                      {host.detail ? ` — ${host.detail}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Purpose of Visit"
                  placeholder="e.g. Delivery, Guest, Maintenance"
                  value={form.purpose}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, purpose: e.target.value }))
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
              {saving ? 'Submitting...' : 'Submit Walk-In'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* View Dialog */}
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
                ['Purpose', selected.purpose],
                ['Host', `${selected.host_name} (${selected.host_code})`],
                ['Host Location / Dept', selected.host_detail],
                ['Status', selected.status],
                ['Pass Code', selected.visitor_pass_code],
                ['Valid Until', formatDate(selected.valid_until)],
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
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
