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
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import StarOutlinedIcon from '@mui/icons-material/StarOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import api from '../services/api';
import { C, gradientButton } from '../theme/entriviaTheme';
import { secondaryButtonSx } from '../theme/formStyles';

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
  resident_code: '',
  flat_id: '',
  phone: '',
  is_primary: false,
};

const emptyTransferForm = {
  flat_id: '',
  new_primary_resident_id: '',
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

function formatFlatLabel(flat) {
  const blockPart = flat.block ? ` · Block ${flat.block}` : '';
  const floorPart =
    flat.floor !== null && flat.floor !== undefined
      ? ` · Floor ${flat.floor}`
      : '';
  return `Flat ${flat.flat_number}${blockPart}${floorPart}`;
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

function PrimaryChip({ isPrimary }) {
  if (!isPrimary) return null;

  return (
    <Chip
      size="small"
      icon={<StarOutlinedIcon sx={{ fontSize: 14, color: `${colors.yellow} !important` }} />}
      label="Primary"
      sx={{
        height: 22,
        bgcolor: 'rgba(255,226,89,0.14)',
        color: colors.yellow,
        border: `1px solid ${colors.border}`,
        fontWeight: 700,
        fontSize: 10.5,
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

export default function ResidentManagement() {
  const [residents, setResidents] = useState([]);
  const [allResidents, setAllResidents] = useState([]);
  const [flats, setFlats] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [flatFilter, setFlatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  const [dialog, setDialog] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [transferForm, setTransferForm] = useState(emptyTransferForm);

  const request = useCallback((method, url, data, params) => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    return api({
      method,
      url,
      data,
      params,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }, []);

  const fetchData = useCallback(
    async (selectedFlatId) => {
      const residentParams =
        selectedFlatId && selectedFlatId !== 'all'
          ? { flat_id: selectedFlatId }
          : undefined;

      const [flatsRes, filteredResidentsRes, allResidentsRes] =
        await Promise.all([
          request('get', '/organization-admin/flats'),
          request('get', '/organization-admin/residents', undefined, residentParams),
          residentParams
            ? request('get', '/organization-admin/residents')
            : Promise.resolve(null),
        ]);

      const loadedFlats = flatsRes.data;
      const loadedResidents = filteredResidentsRes.data;
      const fullResidents = allResidentsRes
        ? allResidentsRes.data
        : loadedResidents;

      return {
        flats: loadedFlats,
        residents: loadedResidents,
        allResidents: fullResidents,
      };
    },
    [request]
  );

  const loadData = useCallback(
    async (selectedFlatId = flatFilter) => {
      setLoading(true);
      setError('');

      try {
        const result = await fetchData(selectedFlatId);
        setFlats(result.flats);
        setResidents(result.residents);
        setAllResidents(result.allResidents);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [fetchData, flatFilter]
  );

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const result = await fetchData(flatFilter);
        if (!cancelled) {
          setFlats(result.flats);
          setResidents(result.residents);
          setAllResidents(result.allResidents);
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
  }, [fetchData, flatFilter]);

  const activeFlats = useMemo(
    () => flats.filter((flat) => flat.is_active),
    [flats]
  );

  const selectedAddFlat = useMemo(
    () => flats.find((flat) => flat.flat_id === form.flat_id) || null,
    [flats, form.flat_id]
  );

  const transferEligibleFlats = useMemo(() => {
    return activeFlats.filter((flat) =>
      allResidents.some(
        (resident) =>
          resident.flat_id === flat.flat_id &&
          resident.is_active &&
          !resident.is_primary
      )
    );
  }, [activeFlats, allResidents]);

  const transferCandidates = useMemo(() => {
    if (!transferForm.flat_id) return [];
    return allResidents.filter(
      (resident) =>
        resident.flat_id === transferForm.flat_id &&
        resident.is_active &&
        !resident.is_primary
    );
  }, [allResidents, transferForm.flat_id]);

  const currentPrimaryForTransferFlat = useMemo(() => {
    if (!transferForm.flat_id) return null;
    return (
      allResidents.find(
        (resident) =>
          resident.flat_id === transferForm.flat_id && resident.is_primary
      ) || null
    );
  }, [allResidents, transferForm.flat_id]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
    setShowPassword(false);
    setTransferForm(emptyTransferForm);
    setDialogError('');
  };

  const openAdd = () => {
    const defaultFlat =
      flatFilter !== 'all'
        ? activeFlats.find((f) => f.flat_id === flatFilter) || activeFlats[0]
        : activeFlats[0];

    setSelected(null);
    setForm({
      ...emptyForm,
      flat_id: defaultFlat ? defaultFlat.flat_id : '',
      is_primary: defaultFlat ? !defaultFlat.primary_resident_id : false,
    });
    setShowPassword(false);
    setDialogError('');
    setError('');
    setDialog('add');
  };

  const openEdit = (resident) => {
    setSelected(resident);
    setForm({
      full_name: resident.full_name || '',
      email: resident.email || '',
      password: '',
      resident_code: resident.resident_code || '',
      flat_id: resident.flat_id || '',
      phone: resident.phone || '',
      is_primary: Boolean(resident.is_primary),
    });
    setDialogError('');
    setError('');
    setDialog('edit');
  };

  const openView = async (resident) => {
    setSelected(resident);
    setDialogError('');
    setError('');
    setDialog('view');

    try {
      const response = await request(
        'get',
        `/organization-admin/residents/${resident.resident_profile_id}`
      );
      setSelected(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setDialog('');
    }
  };

  const openStatusDialog = (resident) => {
    setSelected(resident);
    setDialogError('');
    setError('');
    setDialog('status');
  };

  const openTransferDialog = (presetResident = null) => {
    setDialogError('');
    setError('');

    if (presetResident) {
      setTransferForm({
        flat_id: presetResident.flat_id,
        new_primary_resident_id: presetResident.resident_profile_id,
      });
    } else {
      const firstFlat = transferEligibleFlats[0];
      const firstCandidate = firstFlat
        ? allResidents.find(
            (r) =>
              r.flat_id === firstFlat.flat_id &&
              r.is_active &&
              !r.is_primary
          )
        : null;

      setTransferForm({
        flat_id: firstFlat ? firstFlat.flat_id : '',
        new_primary_resident_id: firstCandidate
          ? firstCandidate.resident_profile_id
          : '',
      });
    }

    setDialog('transfer');
  };

  const handleFormChange = (event) => {
    const { name, value, checked, type } = event.target;
    setDialogError('');

    if (name === 'flat_id') {
      const targetFlat = flats.find((f) => f.flat_id === value);
      setForm((previous) => ({
        ...previous,
        flat_id: value,
        is_primary: targetFlat ? !targetFlat.primary_resident_id : false,
      }));
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleTransferFlatChange = (event) => {
    const nextFlatId = event.target.value;
    setDialogError('');

    const firstCandidate = allResidents.find(
      (r) =>
        r.flat_id === nextFlatId && r.is_active && !r.is_primary
    );

    setTransferForm({
      flat_id: nextFlatId,
      new_primary_resident_id: firstCandidate
        ? firstCandidate.resident_profile_id
        : '',
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setDialogError('');
    setError('');
    setSuccess('');

    const fullName = form.full_name.trim();
    const residentCode = form.resident_code.trim().toUpperCase();
    const phone = form.phone.trim() || null;

    if (fullName.length < 2) {
      setDialogError('Full name must be at least 2 characters.');
      return;
    }

    if (!residentCode) {
      setDialogError('Resident code is required.');
      return;
    }

    if (dialog === 'add') {
      if (!form.flat_id) {
        setDialogError('Please select an active flat.');
        return;
      }

      if (form.password.length < 12) {
        setDialogError('Password must be at least 12 characters.');
        return;
      }
    }

    setSaving(true);

    try {
      if (dialog === 'add') {
        await request('post', '/organization-admin/residents', {
          full_name: fullName,
          email: form.email.trim().toLowerCase(),
          password: form.password,
          resident_code: residentCode,
          flat_id: form.flat_id,
          phone,
          is_primary: Boolean(form.is_primary),
        });

        setSuccess(`Resident ${fullName} registered successfully.`);
      } else if (dialog === 'edit' && selected) {
        await request(
          'patch',
          `/organization-admin/residents/${selected.resident_profile_id}`,
          {
            full_name: fullName,
            resident_code: residentCode,
            phone,
          }
        );

        setSuccess(`Resident ${fullName} updated successfully.`);
      }

      setDialog('');
      setSelected(null);
      setForm(emptyForm);
      setShowPassword(false);
      await loadData(flatFilter);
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
        `/organization-admin/residents/${selected.resident_profile_id}/${action}`
      );

      setSuccess(
        `Resident ${selected.full_name} ${action === 'activate' ? 'activated' : 'deactivated'} successfully.`
      );
      setDialog('');
      setSelected(null);
      await loadData(flatFilter);
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTransferPrimary = async (event) => {
    event.preventDefault();
    if (!transferForm.flat_id || !transferForm.new_primary_resident_id) {
      setDialogError('Please select both a flat and a resident.');
      return;
    }

    setSaving(true);
    setDialogError('');
    setError('');
    setSuccess('');

    try {
      const response = await request(
        'post',
        `/organization-admin/flats/${transferForm.flat_id}/transfer-primary`,
        {
          new_primary_resident_id: transferForm.new_primary_resident_id,
        }
      );

      const promoted = response.data;
      setSuccess(
        `Primary responsibility transferred to ${promoted.full_name} (Flat ${promoted.flat_number}).`
      );
      setDialog('');
      setTransferForm(emptyTransferForm);
      await loadData(flatFilter);
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredResidents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return residents.filter((resident) => {
      const matchesSearch =
        !keyword ||
        [
          resident.full_name,
          resident.email,
          resident.resident_code,
          resident.phone,
          resident.flat_number,
          resident.block,
        ].some((value) =>
          String(value || '').toLowerCase().includes(keyword)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && resident.is_active) ||
        (statusFilter === 'inactive' && !resident.is_active);

      const matchesRole =
        roleFilter === 'all' ||
        (roleFilter === 'primary' && resident.is_primary) ||
        (roleFilter === 'additional' && !resident.is_primary);

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [residents, search, statusFilter, roleFilter]);

  const activeResidentsCount = allResidents.filter(
    (resident) => resident.is_active
  ).length;

  const activePrimaryCount = allResidents.filter(
    (resident) => resident.is_active && resident.is_primary
  ).length;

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
            Resident Management
          </Typography>
          <Typography
            sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}
          >
            Register residents, assign flats, manage account status, and transfer primary responsibility.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.2}
        >
          <Button
            startIcon={<SwapHorizOutlinedIcon />}
            onClick={() => openTransferDialog()}
            disabled={transferEligibleFlats.length === 0}
            sx={{
              ...secondaryButtonSx,
              px: 2,
              py: 1,
              borderColor: colors.border,
            }}
          >
            Transfer Primary
          </Button>

          <Button
            startIcon={<AddOutlinedIcon />}
            onClick={openAdd}
            disabled={activeFlats.length === 0}
            sx={primaryButtonSx}
          >
            Add Resident
          </Button>
        </Stack>
      </Stack>

      {!loading && activeFlats.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Create and activate at least one flat before registering residents.
        </Alert>
      )}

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
          ['Total Residents', allResidents.length],
          ['Active Residents', activeResidentsCount],
          ['Active Primary Residents', activePrimaryCount],
          [
            'Inactive Residents',
            allResidents.length - activeResidentsCount,
          ],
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
          direction={{ xs: 'column', lg: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by name, email, resident code, flat, or phone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ ...inputSx, minWidth: { lg: 280 }, flexGrow: 1 }}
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
              label="Flat"
              value={flatFilter}
              onChange={(event) => setFlatFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 185 }}
            >
              <MenuItem value="all">All Flats</MenuItem>
              {flats.map((flat) => (
                <MenuItem key={flat.flat_id} value={flat.flat_id}>
                  Flat {flat.flat_number}
                  {flat.block ? ` (Block ${flat.block})` : ''}
                  {!flat.is_active ? ' [Inactive]' : ''}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Type"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 145 }}
            >
              <MenuItem value="all">All Residents</MenuItem>
              <MenuItem value="primary">Primary Only</MenuItem>
              <MenuItem value="additional">Additional Only</MenuItem>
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

            <Tooltip title="Refresh residents">
              <IconButton
                onClick={() => loadData(flatFilter)}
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
        ) : filteredResidents.length === 0 ? (
          <Stack
            alignItems="center"
            spacing={1.5}
            sx={{ py: 6 }}
          >
            <GroupsOutlinedIcon
              sx={{ fontSize: 45, color: colors.muted }}
            />
            <Typography sx={{ fontSize: 13 }}>
              {residents.length === 0
                ? 'No residents found for the selected flat.'
                : 'No residents match your search or filters.'}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredResidents.map((resident) => (
              <Paper
                key={resident.resident_profile_id}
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
                      {resident.full_name?.charAt(0)?.toUpperCase() || 'R'}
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
                          sx={{ fontSize: 13.5, fontWeight: 800 }}
                        >
                          {resident.full_name}
                        </Typography>

                        <PrimaryChip isPrimary={resident.is_primary} />
                      </Stack>

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: colors.muted,
                          overflowWrap: 'anywhere',
                          mt: 0.2,
                        }}
                      >
                        {resident.email}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: colors.muted,
                          mt: 0.5,
                        }}
                      >
                        {resident.resident_code}
                        {' · '}
                        {formatFlatLabel(resident)}
                        {resident.phone ? ` · ${resident.phone}` : ''}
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
                    spacing={0.8}
                  >
                    <StatusChip active={resident.is_active} />

                    {resident.is_active && !resident.is_primary && (
                      <Tooltip title="Make Primary Resident">
                        <IconButton
                          size="small"
                          onClick={() => openTransferDialog(resident)}
                          sx={{ color: colors.yellow }}
                        >
                          <SwapHorizOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => openView(resident)}
                        sx={{ color: colors.muted }}
                      >
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Edit Resident">
                      <IconButton
                        size="small"
                        onClick={() => openEdit(resident)}
                        sx={{ color: colors.yellow }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip
                      title={
                        resident.is_active
                          ? 'Deactivate Resident'
                          : 'Activate Resident'
                      }
                    >
                      <IconButton
                        size="small"
                        onClick={() => openStatusDialog(resident)}
                        sx={{
                          color: resident.is_active
                            ? colors.orange
                            : colors.green,
                        }}
                      >
                        {resident.is_active ? (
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

      {/* Add / Edit Resident Dialog */}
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
            {dialog === 'add' ? 'Register Resident' : 'Edit Resident'}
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
                  label="Resident Code"
                  name="resident_code"
                  placeholder="e.g. RES-101"
                  value={form.resident_code}
                  onChange={handleFormChange}
                  helperText="Unique within your apartment"
                  sx={inputSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  name="phone"
                  placeholder="e.g. +919800000101"
                  value={form.phone}
                  onChange={handleFormChange}
                  sx={inputSx}
                />
              </Grid>

              {dialog === 'add' ? (
                <>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      required
                      select
                      size="small"
                      label="Assigned Flat"
                      name="flat_id"
                      value={form.flat_id}
                      onChange={handleFormChange}
                      helperText={
                        selectedAddFlat
                          ? selectedAddFlat.primary_resident_name
                            ? `Active primary resident: ${selectedAddFlat.primary_resident_name}`
                            : 'No active primary resident in this flat yet'
                          : 'Select an active flat'
                      }
                      sx={inputSx}
                    >
                      {activeFlats.map((flat) => (
                        <MenuItem key={flat.flat_id} value={flat.flat_id}>
                          {formatFlatLabel(flat)}
                          {flat.primary_resident_name
                            ? ` — Primary: ${flat.primary_resident_name}`
                            : ' — No active primary'}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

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

                  <Grid size={{ xs: 12 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          name="is_primary"
                          checked={form.is_primary}
                          onChange={handleFormChange}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': {
                              color: colors.yellow,
                            },
                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                              backgroundColor: colors.orange,
                            },
                          }}
                        />
                      }
                      label={
                        <Typography sx={{ fontSize: 13 }}>
                          Set as Primary Resident for this flat
                        </Typography>
                      }
                    />
                  </Grid>
                </>
              ) : (
                <Grid size={{ xs: 12 }}>
                  <Alert
                    severity="info"
                    sx={{
                      bgcolor: 'rgba(255,226,89,0.06)',
                      color: colors.muted,
                      border: `1px solid ${colors.border}`,
                    }}
                  >
                    Email ({selected?.email}) and flat assignment (
                    {selected ? formatFlatLabel(selected) : '—'}) cannot be
                    changed here. Use &ldquo;Transfer Primary&rdquo; to change
                    primary responsibility.
                  </Alert>
                </Grid>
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
                  ? 'Register Resident'
                  : 'Save Changes'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* View Resident Details Dialog */}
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
          Resident Details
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
                    label="Resident Code"
                    value={selected.resident_code}
                  />
                  <DetailRow label="Email" value={selected.email} />
                  <DetailRow label="Phone" value={selected.phone} />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <DetailRow
                    label="Assigned Flat"
                    value={formatFlatLabel(selected)}
                  />
                  <Box sx={{ py: 1 }}>
                    <Typography
                      sx={{ fontSize: 11, color: colors.muted, mb: 0.5 }}
                    >
                      Responsibility
                    </Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                      {selected.is_primary
                        ? 'Primary Resident'
                        : 'Additional Resident'}
                    </Typography>
                  </Box>
                  <Box sx={{ py: 1 }}>
                    <Typography
                      sx={{ fontSize: 11, color: colors.muted, mb: 0.5 }}
                    >
                      Account Status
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

              <Stack
                direction="row"
                spacing={1.5}
                justifyContent="flex-end"
              >
                {selected.is_active && !selected.is_primary && (
                  <Button
                    onClick={() => openTransferDialog(selected)}
                    sx={{
                      color: colors.yellow,
                      textTransform: 'none',
                      fontWeight: 700,
                    }}
                  >
                    Make Primary
                  </Button>
                )}
                <Button
                  onClick={() => openEdit(selected)}
                  sx={{
                    color: colors.yellow,
                    textTransform: 'none',
                    fontWeight: 700,
                  }}
                >
                  Edit Resident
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
          Confirm Resident Status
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

          {selected?.is_active && selected?.is_primary && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              This resident is currently the primary resident for{' '}
              <strong>Flat {selected.flat_number}</strong>. If other active
              residents exist in this flat, transfer primary responsibility
              before deactivating.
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

      {/* Transfer Primary Resident Dialog */}
      <Dialog
        open={dialog === 'transfer'}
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
        <Box component="form" onSubmit={handleTransferPrimary}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Transfer Primary Responsibility
          </DialogTitle>

          <DialogContent>
            {dialogError && (
              <Alert severity="error" sx={{ mb: 2, mt: 0.5 }}>
                {dialogError}
              </Alert>
            )}

            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <TextField
                fullWidth
                required
                select
                size="small"
                label="Select Flat"
                value={transferForm.flat_id}
                onChange={handleTransferFlatChange}
                sx={inputSx}
              >
                {transferEligibleFlats.map((flat) => (
                  <MenuItem key={flat.flat_id} value={flat.flat_id}>
                    {formatFlatLabel(flat)}
                  </MenuItem>
                ))}
              </TextField>

              {currentPrimaryForTransferFlat && (
                <Paper
                  sx={{
                    p: 1.8,
                    bgcolor: colors.elevated,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 2,
                  }}
                >
                  <Typography sx={{ fontSize: 11, color: colors.muted }}>
                    Current Primary Resident
                  </Typography>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700, mt: 0.4 }}>
                    {currentPrimaryForTransferFlat.full_name} (
                    {currentPrimaryForTransferFlat.resident_code})
                  </Typography>
                </Paper>
              )}

              <TextField
                fullWidth
                required
                select
                size="small"
                label="New Primary Resident"
                value={transferForm.new_primary_resident_id}
                onChange={(event) => {
                  setDialogError('');
                  setTransferForm((prev) => ({
                    ...prev,
                    new_primary_resident_id: event.target.value,
                  }));
                }}
                helperText="Only active additional residents in the selected flat are eligible"
                sx={inputSx}
              >
                {transferCandidates.map((resident) => (
                  <MenuItem
                    key={resident.resident_profile_id}
                    value={resident.resident_profile_id}
                  >
                    {resident.full_name} ({resident.resident_code})
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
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
              disabled={
                saving ||
                !transferForm.flat_id ||
                !transferForm.new_primary_resident_id
              }
              sx={primaryButtonSx}
            >
              {saving ? 'Transferring...' : 'Transfer Primary'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
