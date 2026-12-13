
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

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
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

import { API_URL } from '../services/api';
const TOKEN_KEY = 'entrivia_org_admin_token';

const colors = {
  bg: '#0D0D0F',
  card: '#1A1A1E',
  elevated: '#252529',
  yellow: '#FFE259',
  orange: '#FF6A00',
  muted: '#B5B5BC',
  white: '#FFFFFF',
  border: 'rgba(255,226,89,0.13)',
  green: '#4ADE80',
};

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  employee_code: '',
  department: '',
  designation: '',
  phone: '',
};

const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: colors.white,
    bgcolor: colors.elevated,
    '& fieldset': { borderColor: colors.border },
    '&:hover fieldset': { borderColor: colors.yellow },
    '&.Mui-focused fieldset': { borderColor: colors.yellow },
  },
  '& .MuiInputLabel-root': { color: colors.muted },
  '& .MuiInputLabel-root.Mui-focused': { color: colors.yellow },
  '& .MuiSelect-icon': { color: colors.muted },
};

const primaryButtonSx = {
  bgcolor: colors.yellow,
  color: '#111111',
  fontWeight: 800,
  textTransform: 'none',
  '&:hover': { bgcolor: '#FFCE42' },
  '&.Mui-disabled': {
    bgcolor: '#61572D',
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

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [dialog, setDialog] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const api = useCallback((method, path, data) => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    return axios({
      method,
      url: `${API_URL}${path}`,
      data,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api(
        'get',
        '/organization-admin/employees'
      );

      setEmployees(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const closeDialog = () => {
    if (saving) return;
    setDialog('');
    setSelected(null);
    setForm(emptyForm);
  };

  const openAdd = () => {
    setSelected(null);
    setForm(emptyForm);
    setDialog('add');
    setError('');
  };

  const openEdit = (employee) => {
    setSelected(employee);
    setForm({
      full_name: employee.full_name || '',
      email: employee.email || '',
      password: '',
      employee_code: employee.employee_code || '',
      department: employee.department || '',
      designation: employee.designation || '',
      phone: employee.phone || '',
    });
    setDialog('edit');
    setError('');
  };

  const openView = async (employee) => {
    setSelected(employee);
    setDialog('view');
    setError('');

    try {
      const response = await api(
        'get',
        `/organization-admin/employees/${employee.user_id}`
      );

      setSelected(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setDialog('');
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (dialog === 'add') {
        await api(
          'post',
          '/organization-admin/employees',
          {
            full_name: form.full_name.trim(),
            email: form.email.trim(),
            password: form.password,
            employee_code: form.employee_code.trim(),
            department: form.department.trim() || null,
            designation: form.designation.trim() || null,
            phone: form.phone.trim() || null,
          }
        );

        setSuccess('Employee registered successfully.');
      } else if (dialog === 'edit') {
        await api(
          'patch',
          `/organization-admin/employees/${selected.user_id}`,
          {
            full_name: form.full_name.trim(),
            employee_code: form.employee_code.trim(),
            department: form.department.trim() || null,
            designation: form.designation.trim() || null,
            phone: form.phone.trim() || null,
          }
        );

        setSuccess('Employee updated successfully.');
      }

      setDialog('');
      setSelected(null);
      setForm(emptyForm);
      await loadEmployees();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!selected) return;

    setSaving(true);
    setError('');
    setSuccess('');

    const action = selected.is_active
      ? 'deactivate'
      : 'activate';

    try {
      await api(
        'post',
        `/organization-admin/employees/${selected.user_id}/${action}`
      );

      setSuccess(
        `Employee ${action === 'activate' ? 'activated' : 'deactivated'} successfully.`
      );

      setDialog('');
      setSelected(null);
      await loadEmployees();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredEmployees = employees.filter((employee) => {
    const keyword = search.toLowerCase();

    const matchesSearch = [
      employee.full_name,
      employee.email,
      employee.employee_code,
      employee.department,
      employee.designation,
    ].some((value) =>
      String(value || '').toLowerCase().includes(keyword)
    );

    const matchesStatus =
      filter === 'all' ||
      (filter === 'active' && employee.is_active) ||
      (filter === 'inactive' && !employee.is_active);

    return matchesSearch && matchesStatus;
  });

  const activeCount = employees.filter(
    (employee) => employee.is_active
  ).length;

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
            Employee Management
          </Typography>
          <Typography
            sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}
          >
            Manage employees in your organization.
          </Typography>
        </Box>

        <Button
          startIcon={<AddOutlinedIcon />}
          onClick={openAdd}
          sx={primaryButtonSx}
        >
          Add Employee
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

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          ['Total Employees', employees.length],
          ['Active Employees', activeCount],
          ['Inactive Employees', employees.length - activeCount],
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
            placeholder="Search employees..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ ...inputSx, minWidth: { md: 300 } }}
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

          <Stack direction="row" spacing={1}>
            <TextField
              select
              size="small"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              sx={{ ...inputSx, minWidth: 130 }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>

            <Tooltip title="Refresh employees">
              <IconButton
                onClick={loadEmployees}
                sx={{ color: colors.yellow }}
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
        ) : filteredEmployees.length === 0 ? (
          <Stack
            alignItems="center"
            spacing={1.5}
            sx={{ py: 6 }}
          >
            <GroupsOutlinedIcon
              sx={{ fontSize: 45, color: colors.muted }}
            />
            <Typography sx={{ fontSize: 13 }}>
              No employees found.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredEmployees.map((employee) => (
              <Paper
                key={employee.user_id}
                sx={{
                  p: 2,
                  bgcolor: colors.elevated,
                  border: `1px solid ${colors.border}`,
                  borderRadius: 2,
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
                      {employee.full_name?.charAt(0) || 'E'}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{ fontSize: 13, fontWeight: 800 }}
                      >
                        {employee.full_name}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: colors.muted,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {employee.email}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 10,
                          color: colors.muted,
                          mt: 0.5,
                        }}
                      >
                        {employee.employee_code}
                        {' · '}
                        {employee.department || 'No department'}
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
                    <StatusChip active={employee.is_active} />

                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => openView(employee)}
                        sx={{ color: colors.muted }}
                      >
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => openEdit(employee)}
                        sx={{ color: colors.yellow }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip
                      title={
                        employee.is_active
                          ? 'Deactivate'
                          : 'Activate'
                      }
                    >
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelected(employee);
                          setDialog('status');
                          setError('');
                        }}
                        sx={{
                          color: employee.is_active
                            ? colors.orange
                            : colors.green,
                        }}
                      >
                        {employee.is_active ? (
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
            },
          },
        }}
      >
        <Box component="form" onSubmit={handleSave}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            {dialog === 'add' ? 'Add Employee' : 'Edit Employee'}
          </DialogTitle>

          <DialogContent>
            <Grid container spacing={2} sx={{ pt: 1 }}>
              {[
                ['full_name', 'Full Name'],
                ['employee_code', 'Employee Code'],
                ['department', 'Department'],
                ['designation', 'Designation'],
                ['phone', 'Phone'],
              ].map(([name, label]) => (
                <Grid
                  key={name}
                  size={{
                    xs: 12,
                    sm: name === 'full_name' ? 12 : 6,
                  }}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label={label}
                    name={name}
                    value={form[name]}
                    onChange={handleFormChange}
                    required={
                      name === 'full_name' ||
                      name === 'employee_code'
                    }
                    sx={inputSx}
                  />
                </Grid>
              ))}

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
                      type="password"
                      label="Password (minimum 12 characters)"
                      name="password"
                      value={form.password}
                      onChange={handleFormChange}
                      inputProps={{ minLength: 12 }}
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
              sx={{ color: colors.muted }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              sx={primaryButtonSx}
            >
              {saving ? 'Saving...' : 'Save Employee'}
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
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Employee Details
          <IconButton
            onClick={closeDialog}
            sx={{ float: 'right', color: colors.muted }}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {selected && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailRow label="Name" value={selected.full_name} />
                <DetailRow
                  label="Employee Code"
                  value={selected.employee_code}
                />
                <DetailRow
                  label="Department"
                  value={selected.department}
                />
                <DetailRow
                  label="Designation"
                  value={selected.designation}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailRow label="Email" value={selected.email} />
                <DetailRow label="Phone" value={selected.phone} />
                <DetailRow label="Role" value={selected.role} />
                <Box sx={{ mt: 1 }}>
                  <StatusChip active={selected.is_active} />
                </Box>
              </Grid>
            </Grid>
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
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Confirm Employee Status
        </DialogTitle>

        <DialogContent>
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
            sx={{ color: colors.muted }}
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
