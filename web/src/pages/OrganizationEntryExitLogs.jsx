import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Box,
  Chip,
  CircularProgress,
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

import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import api from '../services/api';
import { C } from '../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_org_admin_token';

const colors = {
  card: C.surface || '#1A1A1E',
  elevated: '#252529',
  yellow: C.yellow || '#FFE259',
  muted: C.muted || '#B5B5BC',
  white: C.text || '#FFFFFF',
  border: 'rgba(255,226,89,0.13)',
  green: '#4ADE80',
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
  '& .MuiSelect-icon': { color: colors.muted },
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (!error.response) return 'Unable to connect to the backend.';
  return 'Something went wrong. Please try again.';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

export default function OrganizationEntryExitLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const fetchLogs = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const response = await api.get('/organization-admin/entry-exit', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchLogs();
      setLogs(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchLogs]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchLogs();
        if (!cancelled) {
          setLogs(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [fetchLogs]);

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesSearch =
        !keyword ||
        [
          log.subject_name,
          log.subject_code,
          log.subject_detail,
          log.gate_name,
          log.recorded_by_guard_name,
        ].some((val) => String(val || '').toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === 'all' || log.status === statusFilter;
      const matchesType =
        typeFilter === 'all' || log.subject_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [logs, search, statusFilter, typeFilter]);

  const checkedInCount = logs.filter((l) => l.status === 'checked_in').length;

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
          Gate Access &amp; Entry / Exit Logs
        </Typography>
        <Typography sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}>
          Real-time tracking of employee, resident, and visitor entries and
          exits across your gates.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          ['Total Gate Logs', logs.length],
          ['Currently Checked In', checkedInCount],
          ['Checked Out', logs.length - checkedInCount],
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
            placeholder="Search by person, code, gate, or guard..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ ...inputSx, minWidth: { md: 280 }, flexGrow: 1 }}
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

          <Stack direction="row" spacing={1.2} alignItems="center">
            <TextField
              select
              size="small"
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{ ...inputSx, minWidth: 135 }}
            >
              <MenuItem value="all">All Types</MenuItem>
              <MenuItem value="employee">Employee</MenuItem>
              <MenuItem value="resident">Resident</MenuItem>
              <MenuItem value="visitor">Visitor</MenuItem>
            </TextField>

            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ ...inputSx, minWidth: 145 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="checked_in">Checked In</MenuItem>
              <MenuItem value="checked_out">Checked Out</MenuItem>
            </TextField>

            <Tooltip title="Refresh logs">
              <IconButton onClick={loadLogs} sx={{ color: colors.yellow }}>
                <RefreshOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: colors.yellow }} />
          </Box>
        ) : filteredLogs.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <HistoryRoundedIcon sx={{ fontSize: 45, color: colors.muted }} />
            <Typography sx={{ fontSize: 13 }}>No gate logs found.</Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredLogs.map((log) => (
              <Paper
                key={log.log_id}
                sx={{
                  p: 2,
                  bgcolor: colors.elevated,
                  border: `1px solid ${colors.border}`,
                  borderRadius: 2,
                }}
              >
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', md: 'center' }}
                  spacing={1.5}
                >
                  <Box>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>
                      {log.subject_name} ({log.subject_type.toUpperCase()})
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: colors.muted }}>
                      Entry: {formatDate(log.entry_time)}
                      {log.exit_time ? ` · Exit: ${formatDate(log.exit_time)}` : ''}
                    </Typography>
                    <Typography sx={{ fontSize: 10.5, color: colors.muted, mt: 0.3 }}>
                      {log.gate_name || 'Main Gate'} ·{' '}
                      {log.verification_method === 'qr_scan' ? 'QR Scan' : 'Manual'}
                      {log.recorded_by_guard_name
                        ? ` · Guard: ${log.recorded_by_guard_name}`
                        : ''}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    label={
                      log.status === 'checked_in' ? 'CHECKED IN' : 'CHECKED OUT'
                    }
                    sx={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      bgcolor:
                        log.status === 'checked_in'
                          ? 'rgba(74,222,128,0.1)'
                          : 'rgba(181,181,188,0.14)',
                      color:
                        log.status === 'checked_in' ? colors.green : colors.muted,
                    }}
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
