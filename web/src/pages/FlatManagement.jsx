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
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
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
  flat_number: '',
  block: '',
  floor: '',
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
        {value === 0 ? '0' : value || '—'}
      </Typography>
    </Box>
  );
}

export default function FlatManagement() {
  const [flats, setFlats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [blockFilter, setBlockFilter] = useState('all');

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

  const fetchFlats = useCallback(async () => {
    const response = await request(
      'get',
      '/organization-admin/flats'
    );
    return response.data;
  }, [request]);

  const loadFlats = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchFlats();
      setFlats(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchFlats]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchFlats();
        if (!cancelled) {
          setFlats(data);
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
  }, [fetchFlats]);

  const blockOptions = useMemo(() => {
    const blocks = new Set();
    flats.forEach((flat) => {
      blocks.add(flat.block ? flat.block : '__NONE__');
    });
    return Array.from(blocks).sort((a, b) => {
      if (a === '__NONE__') return 1;
      if (b === '__NONE__') return -1;
      return a.localeCompare(b);
    });
  }, [flats]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
    setDialogError('');
  };

  const openAdd = () => {
    setSelected(null);
    setForm(emptyForm);
    setDialogError('');
    setError('');
    setDialog('add');
  };

  const openEdit = (flat) => {
    setSelected(flat);
    setForm({
      flat_number: flat.flat_number || '',
      block: flat.block || '',
      floor:
        flat.floor !== null && flat.floor !== undefined
          ? String(flat.floor)
          : '',
    });
    setDialogError('');
    setError('');
    setDialog('edit');
  };

  const openView = async (flat) => {
    setSelected(flat);
    setDialogError('');
    setError('');
    setDialog('view');

    try {
      const response = await request(
        'get',
        `/organization-admin/flats/${flat.flat_id}`
      );
      setSelected(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setDialog('');
    }
  };

  const openStatusDialog = (flat) => {
    setSelected(flat);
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

    const normalizedFlatNumber = form.flat_number.trim().toUpperCase();
    const normalizedBlock = form.block.trim().toUpperCase();
    const floorText = form.floor.trim();

    if (!normalizedFlatNumber) {
      setDialogError('Flat number is required.');
      return;
    }

    let parsedFloor = null;
    if (floorText !== '') {
      const numericFloor = Number(floorText);
      if (!Number.isInteger(numericFloor)) {
        setDialogError('Floor must be a whole number.');
        return;
      }
      parsedFloor = numericFloor;
    }

    const payload = {
      flat_number: normalizedFlatNumber,
      block: normalizedBlock,
      floor: parsedFloor,
    };

    setSaving(true);

    try {
      if (dialog === 'add') {
        await request(
          'post',
          '/organization-admin/flats',
          payload
        );
        setSuccess(
          `Flat ${normalizedFlatNumber} added successfully.`
        );
      } else if (dialog === 'edit' && selected) {
        await request(
          'patch',
          `/organization-admin/flats/${selected.flat_id}`,
          payload
        );
        setSuccess(
          `Flat ${normalizedFlatNumber} updated successfully.`
        );
      }

      setDialog('');
      setSelected(null);
      setForm(emptyForm);
      await loadFlats();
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

    const action = selected.is_active
      ? 'deactivate'
      : 'activate';

    try {
      await request(
        'post',
        `/organization-admin/flats/${selected.flat_id}/${action}`
      );

      setSuccess(
        `Flat ${selected.flat_number} ${action === 'activate' ? 'activated' : 'deactivated'} successfully.`
      );
      setDialog('');
      setSelected(null);
      await loadFlats();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredFlats = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return flats.filter((flat) => {
      const matchesSearch =
        !keyword ||
        [
          flat.flat_number,
          flat.block,
          flat.floor !== null && flat.floor !== undefined
            ? `floor ${flat.floor}`
            : '',
          flat.primary_resident_name,
        ].some((value) =>
          String(value || '').toLowerCase().includes(keyword)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && flat.is_active) ||
        (statusFilter === 'inactive' && !flat.is_active);

      const flatBlockKey = flat.block ? flat.block : '__NONE__';
      const matchesBlock =
        blockFilter === 'all' || flatBlockKey === blockFilter;

      return matchesSearch && matchesStatus && matchesBlock;
    });
  }, [flats, search, statusFilter, blockFilter]);

  const activeFlatsCount = flats.filter(
    (flat) => flat.is_active
  ).length;

  const totalActiveResidents = flats.reduce(
    (sum, flat) => sum + (flat.active_residents || 0),
    0
  );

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
            Flat Management
          </Typography>
          <Typography
            sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}
          >
            Add, organize, and manage residential flats in your apartment community.
          </Typography>
        </Box>

        <Button
          startIcon={<AddOutlinedIcon />}
          onClick={openAdd}
          sx={primaryButtonSx}
        >
          Add Flat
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
          ['Total Flats', flats.length],
          ['Active Flats', activeFlatsCount],
          ['Inactive Flats', flats.length - activeFlatsCount],
          ['Active Residents', totalActiveResidents],
        ].map(([label, value]) => (
          <Grid key={label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Paper
              sx={{
                p: 2.5,
                bgcolor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: 3,
              }}
            >
              <Typography
                sx={{ fontSize: 11, color: colors.muted }}
              >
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
          spacing={2}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by flat number, block, floor, or primary resident..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ ...inputSx, minWidth: { md: 320 }, flexGrow: 1 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon
                      sx={{ color: colors.muted }}
                    />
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
              label="Block"
              value={blockFilter}
              onChange={(event) => setBlockFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 140 }}
            >
              <MenuItem value="all">All Blocks</MenuItem>
              {blockOptions.map((block) => (
                <MenuItem key={block} value={block}>
                  {block === '__NONE__'
                    ? 'No Block'
                    : `Block ${block}`}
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

            <Tooltip title="Refresh flats">
              <IconButton
                onClick={loadFlats}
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
        ) : filteredFlats.length === 0 ? (
          <Stack
            alignItems="center"
            spacing={1.5}
            sx={{ py: 6 }}
          >
            <ApartmentOutlinedIcon
              sx={{ fontSize: 45, color: colors.muted }}
            />
            <Typography sx={{ fontSize: 13 }}>
              {flats.length === 0
                ? 'No flats registered yet. Click "Add Flat" to get started.'
                : 'No flats match your search or filters.'}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredFlats.map((flat) => (
              <Paper
                key={flat.flat_id}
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
                      <MeetingRoomOutlinedIcon fontSize="small" />
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <Typography
                          sx={{ fontSize: 14, fontWeight: 800 }}
                        >
                          Flat {flat.flat_number}
                        </Typography>

                        <Chip
                          size="small"
                          label={
                            flat.block
                              ? `Block ${flat.block}`
                              : 'No Block'
                          }
                          sx={{
                            height: 20,
                            fontSize: 10,
                            fontWeight: 700,
                            bgcolor: 'rgba(255,255,255,0.06)',
                            color: colors.muted,
                          }}
                        />

                        {flat.floor !== null &&
                          flat.floor !== undefined && (
                            <Typography
                              sx={{
                                fontSize: 11,
                                color: colors.muted,
                              }}
                            >
                              Floor {flat.floor}
                            </Typography>
                          )}
                      </Stack>

                      <Stack
                        direction="row"
                        spacing={1.5}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                        sx={{ mt: 0.6 }}
                      >
                        <Typography
                          sx={{
                            fontSize: 11,
                            color: colors.muted,
                          }}
                        >
                          Residents: {flat.active_residents} active /{' '}
                          {flat.total_residents} total
                        </Typography>

                        <Stack
                          direction="row"
                          spacing={0.5}
                          alignItems="center"
                        >
                          <PersonOutlineOutlinedIcon
                            sx={{
                              fontSize: 14,
                              color: flat.primary_resident_name
                                ? colors.yellow
                                : colors.muted,
                            }}
                          />
                          <Typography
                            sx={{
                              fontSize: 11,
                              color: flat.primary_resident_name
                                ? colors.white
                                : colors.muted,
                            }}
                          >
                            Primary:{' '}
                            {flat.primary_resident_name || 'None assigned'}
                          </Typography>
                        </Stack>
                      </Stack>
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
                    <StatusChip active={flat.is_active} />

                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => openView(flat)}
                        sx={{ color: colors.muted }}
                      >
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Edit Flat">
                      <IconButton
                        size="small"
                        onClick={() => openEdit(flat)}
                        sx={{ color: colors.yellow }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip
                      title={
                        flat.is_active
                          ? 'Deactivate Flat'
                          : 'Activate Flat'
                      }
                    >
                      <IconButton
                        size="small"
                        onClick={() => openStatusDialog(flat)}
                        sx={{
                          color: flat.is_active
                            ? colors.orange
                            : colors.green,
                        }}
                      >
                        {flat.is_active ? (
                          <BlockOutlinedIcon fontSize="small" />
                        ) : (
                          <CheckCircleOutlinedIcon fontSize="small" />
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

      {/* Add / Edit Flat Dialog */}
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
            {dialog === 'add' ? 'Add New Flat' : 'Edit Flat'}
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
                  label="Flat Number"
                  name="flat_number"
                  placeholder="e.g. A-101"
                  value={form.flat_number}
                  onChange={handleFormChange}
                  helperText="Stored in uppercase; unique per block"
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Block / Tower"
                  name="block"
                  placeholder="e.g. A"
                  value={form.block}
                  onChange={handleFormChange}
                  helperText="Optional; leave blank if ungrouped"
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Floor"
                  name="floor"
                  placeholder="e.g. 1"
                  value={form.floor}
                  onChange={handleFormChange}
                  helperText="Optional whole number (e.g. 0 for ground)"
                  sx={inputSx}
                />
              </Grid>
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
                  ? 'Create Flat'
                  : 'Save Changes'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* View Flat Details Dialog */}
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
          Flat Details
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
                  <DetailRow
                    label="Flat Number"
                    value={selected.flat_number}
                  />
                  <DetailRow
                    label="Block"
                    value={selected.block || 'No Block'}
                  />
                  <DetailRow
                    label="Floor"
                    value={selected.floor}
                  />
                  <Box sx={{ py: 1 }}>
                    <Typography
                      sx={{ fontSize: 11, color: colors.muted, mb: 0.5 }}
                    >
                      Status
                    </Typography>
                    <StatusChip active={selected.is_active} />
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <DetailRow
                    label="Total Residents"
                    value={selected.total_residents}
                  />
                  <DetailRow
                    label="Active Residents"
                    value={selected.active_residents}
                  />
                  <DetailRow
                    label="Primary Resident"
                    value={
                      selected.primary_resident_name || 'None assigned'
                    }
                  />
                  <DetailRow
                    label="Created At"
                    value={formatDate(selected.created_at)}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ borderColor: colors.border, my: 2 }} />

              <Stack
                direction="row"
                spacing={1.5}
                justifyContent="flex-end"
              >
                <Button
                  onClick={() => openEdit(selected)}
                  sx={{
                    color: colors.yellow,
                    textTransform: 'none',
                    fontWeight: 700,
                  }}
                >
                  Edit Flat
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

      {/* Activate / Deactivate Confirmation Dialog */}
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
          Confirm Flat Status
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
            <strong>
              Flat {selected?.flat_number}
              {selected?.block ? ` (Block ${selected.block})` : ''}
            </strong>
            ?
          </Typography>

          {selected?.is_active && selected?.active_residents > 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              This flat currently has {selected.active_residents} active{' '}
              {selected.active_residents === 1 ? 'resident' : 'residents'}.
              Deactivate all active residents before deactivating the flat.
            </Alert>
          )}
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
