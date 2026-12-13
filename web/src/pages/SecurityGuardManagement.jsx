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
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import api from '../services/api';
import { C, gradientButton } from '../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_org_admin_token';

const colors = {
  bg: C.background || '#0D0D0F',
  card: C.surface || '#1A1A1E',
  elevated: '#252529',
  yellow: C.yellow || '#FFE259',
  orange: C.orange || '#FF6A00',
  muted: C.muted || '#B5B5BC',
  white: C.text || '#FFFFFF',
  border: 'rgba(255,226,89,0.13)',
  green: '#4ADE80',
};

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  guard_code: '',
  phone: '',
  assigned_gate: '',
  shift: '',
};

const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: colors.white,
    bgcolor: colors.elevated,
    borderRadius: 2,
    '& fieldset': { borderColor: colors.border },
    '&:hover fieldset': { borderColor: colors.yellow },
    '&.Mui-focused fieldset': { borderColor: colors.yellow },
  },
  '& .MuiInputLabel-root': { color: colors.muted },
  '& .MuiInputLabel-root.Mui-focused': { color: colors.yellow },
  '& .MuiFormHelperText-root': { color: colors.muted },
  '& .MuiSelect-icon': { color: colors.muted },
};

const primaryButtonSx = {
  ...gradientButton,
  px: 2.5,
  py: 1,
  '&.Mui-disabled': {
    background: '#61572D',
    color: '#B5B5BC',
  },
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || 'Invalid field')
      .join(', ');
  }

  if (typeof detail === 'string') return detail;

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

function StatusChip({ active }) {
  return (
    <Chip
      size="small"
      label={active ? 'Active' : 'Inactive'}
      sx={{
        bgcolor: active
          ? 'rgba(74,222,128,0.1)'
          : 'rgba(255,106,0,0.1)',
        color: active ? colors.green : colors.orange,
        fontWeight: 700,
        fontSize: 11,
      }}
    />
  );
}

function DetailRow({ label, value }) {
  return (
    <Box sx={{ py: 1 }}>
      <Typography
        sx={{ fontSize: 11, color: colors.muted, mb: 0.5 }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: 13,
          fontWeight: 600,
          overflowWrap: 'anywhere',
        }}
      >
        {value || '—'}
      </Typography>
    </Box>
  );
}

export default function SecurityGuardManagement() {
  const [guards, setGuards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');

  const [dialog, setDialog] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);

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

  const fetchGuards = useCallback(async () => {
    const response = await request(
      'get',
      '/organization-admin/security-guards'
    );
    return response.data;
  }, [request]);

  const loadGuards = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchGuards();
      setGuards(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchGuards]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchGuards();
        if (!cancelled) {
          setGuards(data);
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
  }, [fetchGuards]);

  const shiftOptions = useMemo(() => {
    const shifts = new Set();
    guards.forEach((guard) => {
      if (guard.shift) shifts.add(guard.shift);
    });
    return Array.from(shifts).sort((a, b) => a.localeCompare(b));
  }, [guards]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
    setShowPassword(false);
    setDialogError('');
  };

  const openAdd = () => {
    setSelected(null);
    setForm(emptyForm);
    setShowPassword(false);
    setDialogError('');
    setError('');
    setDialog('add');
  };

  const openEdit = (guard) => {
    setSelected(guard);
    setForm({
      full_name: guard.full_name || '',
      email: guard.email || '',
      password: '',
      guard_code: guard.guard_code || '',
      phone: guard.phone || '',
      assigned_gate: guard.assigned_gate || '',
      shift: guard.shift || '',
    });
    setDialogError('');
    setError('');
    setDialog('edit');
  };

  const openView = async (guard) => {
    setSelected(guard);
    setDialogError('');
    setError('');
    setDialog('view');

    try {
      const response = await request(
        'get',
        `/organization-admin/security-guards/${guard.guard_profile_id}`
      );
      setSelected(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setDialog('');
    }
  };

  const openStatusDialog = (guard) => {
    setSelected(guard);
    setDialogError('');
    setError('');
    setDialog('status');
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setDialogError('');

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setDialogError('');
    setError('');
    setSuccess('');

    const fullName = form.full_name.trim();
    const guardCode = form.guard_code.trim().toUpperCase();
    const phone = form.phone.trim() || null;
    const assignedGate = form.assigned_gate.trim() || null;
    const shift = form.shift.trim() || null;

    if (fullName.length < 2) {
      setDialogError('Full name must be at least 2 characters.');
      return;
    }

    if (!guardCode) {
      setDialogError('Guard code is required.');
      return;
    }

    if (dialog === 'add' && form.password.length < 12) {
      setDialogError('Password must be at least 12 characters.');
      return;
    }

    setSaving(true);

    try {
      if (dialog === 'add') {
        await request('post', '/organization-admin/security-guards', {
          full_name: fullName,
          email: form.email.trim().toLowerCase(),
          password: form.password,
          guard_code: guardCode,
          phone,
          assigned_gate: assignedGate,
          shift,
        });

        setSuccess(`Security guard ${fullName} registered successfully.`);
      } else if (dialog === 'edit' && selected) {
        await request(
          'patch',
          `/organization-admin/security-guards/${selected.guard_profile_id}`,
          {
            full_name: fullName,
            guard_code: guardCode,
            phone,
            assigned_gate: assignedGate,
            shift,
          }
        );

        setSuccess(`Security guard ${fullName} updated successfully.`);
      }

      setDialog('');
      setSelected(null);
      setForm(emptyForm);
      setShowPassword(false);
      await loadGuards();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!selected) return;

    setSaving(true);
    setDialogError('');
    setError('');
    setSuccess('');

    const action = selected.is_active ? 'deactivate' : 'activate';

    try {
      await request(
        'post',
        `/organization-admin/security-guards/${selected.guard_profile_id}/${action}`
      );

      setSuccess(
        `Security guard ${selected.full_name} ${action === 'activate' ? 'activated' : 'deactivated'} successfully.`
      );
      setDialog('');
      setSelected(null);
      await loadGuards();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredGuards = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return guards.filter((guard) => {
      const matchesSearch =
        !keyword ||
        [
          guard.full_name,
          guard.email,
          guard.guard_code,
          guard.assigned_gate,
          guard.shift,
          guard.phone,
        ].some((value) =>
          String(value || '').toLowerCase().includes(keyword)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && guard.is_active) ||
        (statusFilter === 'inactive' && !guard.is_active);

      const matchesShift =
        shiftFilter === 'all' || guard.shift === shiftFilter;

      return matchesSearch && matchesStatus && matchesShift;
    });
  }, [guards, search, statusFilter, shiftFilter]);

  const activeCount = guards.filter((guard) => guard.is_active).length;

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
            Security Guard Management
          </Typography>
          <Typography
            sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}
          >
            Manage gate security personnel, shift assignments, and active accounts.
          </Typography>
        </Box>

        <Button
          startIcon={<AddOutlinedIcon />}
          onClick={openAdd}
          sx={primaryButtonSx}
        >
          Add Security Guard
        </Button>
      </Stack>

      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess('')}
          sx={{ mb: 2 }}
        >
          {success}
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          onClose={() => setError('')}
          sx={{ mb: 2 }}
        >
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          ['Total Security Guards', guards.length],
          ['Active Guards', activeCount],
          ['Inactive Guards', guards.length - activeCount],
        ].map(([label, value]) => (
          <Grid key={label} size={{ xs: 12, sm: 4 }}>
            <Paper
              sx={{
                p: 2.5,
                bgcolor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: 3,
              }}
            >
              <Typography sx={{ fontSize: 11, color: colors.muted }}>
                {label}
              </Typography>

              <Typography
                sx={{
                  fontSize: 27,
                  fontWeight: 800,
                  mt: 1,
                  color: colors.yellow,
                }}
              >
                {value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Main List Card */}
      <Paper
        sx={{
          p: 2.5,
          bgcolor: colors.card,
          border: `1px solid ${colors.border}`,
          borderRadius: 3,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by name, email, guard code, gate, or shift..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ ...inputSx, minWidth: { md: 300 }, flexGrow: 1 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ color: colors.muted }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.2}
            alignItems={{ xs: 'stretch', sm: 'center' }}
          >
            <TextField
              select
              size="small"
              label="Shift"
              value={shiftFilter}
              onChange={(event) => setShiftFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 140 }}
            >
              <MenuItem value="all">All Shifts</MenuItem>
              {shiftOptions.map((shift) => (
                <MenuItem key={shift} value={shift}>
                  {shift}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 130 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>

            <Tooltip title="Refresh security guards">
              <IconButton
                onClick={loadGuards}
                sx={{
                  color: colors.yellow,
                  alignSelf: { xs: 'flex-end', sm: 'center' },
                }}
              >
                <RefreshOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: colors.yellow }} />
          </Box>
        ) : filteredGuards.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <SecurityOutlinedIcon
              sx={{ fontSize: 45, color: colors.muted }}
            />
            <Typography sx={{ fontSize: 13 }}>
              {guards.length === 0
                ? 'No security guards registered yet.'
                : 'No security guards match your search or filters.'}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredGuards.map((guard) => (
              <Paper
                key={guard.guard_profile_id}
                sx={{
                  p: 2,
                  bgcolor: colors.elevated,
                  border: `1px solid ${colors.border}`,
                  borderRadius: 2,
                  transition: 'border-color 0.2s ease',
                  '&:hover': {
                    borderColor: 'rgba(255,226,89,0.35)',
                  },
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
                        color: colors.yellow,
                        fontWeight: 800,
                      }}
                    >
                      {guard.full_name?.charAt(0)?.toUpperCase() || 'G'}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>
                        {guard.full_name}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: colors.muted,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {guard.email}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: colors.muted,
                          mt: 0.5,
                        }}
                      >
                        {guard.guard_code}
                        {' · '}
                        {guard.assigned_gate || 'No gate assigned'}
                        {guard.shift ? ` · ${guard.shift} Shift` : ''}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent={{
                      xs: 'space-between',
                      md: 'flex-end',
                    }}
                    spacing={1}
                  >
                    <StatusChip active={guard.is_active} />

                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => openView(guard)}
                        sx={{ color: colors.muted }}
                      >
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Edit Guard">
                      <IconButton
                        size="small"
                        onClick={() => openEdit(guard)}
                        sx={{ color: colors.yellow }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip
                      title={
                        guard.is_active
                          ? 'Deactivate Guard'
                          : 'Activate Guard'
                      }
                    >
                      <IconButton
                        size="small"
                        onClick={() => openStatusDialog(guard)}
                        sx={{
                          color: guard.is_active
                            ? colors.orange
                            : colors.green,
                        }}
                      >
                        {guard.is_active ? (
                          <PersonOffOutlinedIcon fontSize="small" />
                        ) : (
                          <PersonAddAltOutlinedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Paper>

      {/* Add / Edit Dialog */}
      <Dialog
        open={dialog === 'add' || dialog === 'edit'}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: {
              bgcolor: colors.card,
              color: colors.white,
              border: `1px solid ${colors.border}`,
              borderRadius: 3,
            },
          },
        }}
      >
        <Box component="form" onSubmit={handleSave}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            {dialog === 'add'
              ? 'Register Security Guard'
              : 'Edit Security Guard'}
          </DialogTitle>

          <DialogContent>
            {dialogError && (
              <Alert severity="error" sx={{ mb: 2, mt: 0.5 }}>
                {dialogError}
              </Alert>
            )}

            <Grid container spacing={2} sx={{ pt: 1 }}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Full Name"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleFormChange}
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Guard Code"
                  name="guard_code"
                  placeholder="e.g. GRD-01"
                  value={form.guard_code}
                  onChange={handleFormChange}
                  helperText="Unique within your organization"
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  name="phone"
                  placeholder="e.g. +919811110001"
                  value={form.phone}
                  onChange={handleFormChange}
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Assigned Gate"
                  name="assigned_gate"
                  placeholder="e.g. Main Gate"
                  value={form.assigned_gate}
                  onChange={handleFormChange}
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Shift"
                  name="shift"
                  placeholder="e.g. Morning, Evening, Night"
                  value={form.shift}
                  onChange={handleFormChange}
                  sx={inputSx}
                />
              </Grid>

              {dialog === 'add' && (
                <>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      type="email"
                      label="Email"
                      name="email"
                      value={form.email}
                      onChange={handleFormChange}
                      sx={inputSx}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      type={showPassword ? 'text' : 'password'}
                      label="Password (minimum 12 characters)"
                      name="password"
                      value={form.password}
                      onChange={handleFormChange}
                      slotProps={{
                        htmlInput: { minLength: 12 },
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setShowPassword((prev) => !prev)
                                }
                                sx={{ color: colors.muted }}
                              >
                                {showPassword ? (
                                  <VisibilityOffOutlinedIcon fontSize="small" />
                                ) : (
                                  <VisibilityOutlinedIcon fontSize="small" />
                                )}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                      sx={inputSx}
                    />
                  </Grid>
                </>
              )}
            </Grid>
          </DialogContent>

          <DialogActions sx={{ p: 2.5 }}>
            <Button
              onClick={closeDialog}
              disabled={saving}
              sx={{ color: colors.muted, textTransform: 'none' }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              sx={primaryButtonSx}
            >
              {saving
                ? 'Saving...'
                : dialog === 'add'
                  ? 'Register Guard'
                  : 'Save Changes'}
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
              bgcolor: colors.card,
              color: colors.white,
              border: `1px solid ${colors.border}`,
              borderRadius: 3,
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Security Guard Details
          <IconButton
            onClick={closeDialog}
            sx={{ float: 'right', color: colors.muted }}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {selected && (
            <>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DetailRow label="Full Name" value={selected.full_name} />
                  <DetailRow
                    label="Guard Code"
                    value={selected.guard_code}
                  />
                  <DetailRow label="Email" value={selected.email} />
                  <DetailRow label="Phone" value={selected.phone} />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <DetailRow
                    label="Assigned Gate"
                    value={selected.assigned_gate}
                  />
                  <DetailRow label="Shift" value={selected.shift} />
                  <Box sx={{ py: 1 }}>
                    <Typography
                      sx={{ fontSize: 11, color: colors.muted, mb: 0.5 }}
                    >
                      Status
                    </Typography>
                    <StatusChip active={selected.is_active} />
                  </Box>
                  <DetailRow
                    label="Created At"
                    value={formatDate(selected.created_at)}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ borderColor: colors.border, my: 2 }} />

              <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                <Button
                  onClick={() => openEdit(selected)}
                  sx={{
                    color: colors.yellow,
                    textTransform: 'none',
                    fontWeight: 700,
                  }}
                >
                  Edit Guard
                </Button>
                <Button
                  onClick={closeDialog}
                  sx={{ color: colors.muted, textTransform: 'none' }}
                >
                  Close
                </Button>
              </Stack>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Status Confirmation Dialog */}
      <Dialog
        open={dialog === 'status'}
        onClose={closeDialog}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            sx: {
              bgcolor: colors.card,
              color: colors.white,
              border: `1px solid ${colors.border}`,
              borderRadius: 3,
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Confirm Guard Status
        </DialogTitle>

        <DialogContent>
          {dialogError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {dialogError}
            </Alert>
          )}

          <Typography sx={{ fontSize: 13, color: colors.muted }}>
            Are you sure you want to{' '}
            {selected?.is_active ? 'deactivate' : 'activate'}{' '}
            <strong>{selected?.full_name}</strong>?
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            onClick={closeDialog}
            disabled={saving}
            sx={{ color: colors.muted, textTransform: 'none' }}
          >
            Cancel
          </Button>

          <Button
            onClick={handleStatusChange}
            disabled={saving}
            sx={primaryButtonSx}
          >
            {saving ? 'Updating...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
