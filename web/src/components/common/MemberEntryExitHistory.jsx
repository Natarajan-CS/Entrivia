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

import api from '../../services/api';
import { C, gradientText } from '../../theme/entriviaTheme';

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
  '& .MuiSelect-icon': { color: C.muted },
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

export default function MemberEntryExitHistory({
  tokenKey,
  workspaceLabel = 'Workspace',
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchLogs = useCallback(async () => {
    const token = sessionStorage.getItem(tokenKey);
    const response = await api.get('/entry-exit/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  }, [tokenKey]);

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
          log.gate_name,
          log.recorded_by_guard_name,
          log.pass_code_used,
          log.notes,
        ].some((val) => String(val || '').toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === 'all' || log.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [logs, search, statusFilter]);

  const checkedInCount = logs.filter((l) => l.status === 'checked_in').length;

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
          Entry / Exit History
          <Box component="span" sx={gradientText}>
            .
          </Box>
        </Typography>

        <Typography
          sx={{ color: C.muted, fontSize: 12.5, lineHeight: 1.7, mt: 0.8 }}
        >
          View your recorded gate check-ins, check-outs, and verification
          details.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2}>
        {[
          ['Total Gate Visits', logs.length],
          ['Active Check-Ins', checkedInCount],
          ['Completed Visits', logs.length - checkedInCount],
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

      <Box sx={cardSx}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by gate, guard name, or pass code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ ...inputSx, flexGrow: 1 }}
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
              sx={{ ...inputSx, minWidth: 150 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="checked_in">Checked In</MenuItem>
              <MenuItem value="checked_out">Checked Out</MenuItem>
            </TextField>

            <Tooltip title="Refresh history">
              <IconButton onClick={loadLogs} sx={{ color: C.yellow }}>
                <RefreshOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: C.yellow }} />
          </Box>
        ) : filteredLogs.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <HistoryRoundedIcon sx={{ fontSize: 45, color: C.muted }} />
            <Typography sx={{ fontSize: 13, color: C.muted }}>
              No entry or exit records yet.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredLogs.map((log) => (
              <Paper
                key={log.log_id}
                sx={{
                  p: 2,
                  bgcolor: '#252529',
                  border: `1px solid ${C.border}`,
                  borderRadius: '11px',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1.5}
                >
                  <Box>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 750 }}>
                      {log.gate_name || 'Main Gate'} ·{' '}
                      {log.verification_method === 'qr_scan'
                        ? 'QR Scan'
                        : 'Manual Verification'}
                    </Typography>
                    <Typography sx={{ fontSize: 11.5, color: C.muted, mt: 0.4 }}>
                      Entry: {formatDate(log.entry_time)}
                      {log.exit_time ? ` · Exit: ${formatDate(log.exit_time)}` : ''}
                    </Typography>
                    {log.recorded_by_guard_name && (
                      <Typography sx={{ fontSize: 10.5, color: C.muted, mt: 0.3 }}>
                        Verified by: {log.recorded_by_guard_name}
                      </Typography>
                    )}
                  </Box>

                  <Chip
                    size="small"
                    label={
                      log.status === 'checked_in' ? 'CHECKED IN' : 'CHECKED OUT'
                    }
                    sx={{
                      height: 24,
                      fontSize: 10.5,
                      fontWeight: 700,
                      bgcolor:
                        log.status === 'checked_in'
                          ? 'rgba(34,197,94,0.12)'
                          : 'rgba(181,181,188,0.14)',
                      color: log.status === 'checked_in' ? '#22C55E' : C.muted,
                    }}
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
