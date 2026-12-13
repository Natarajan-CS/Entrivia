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

import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LoginRoundedIcon from '@mui/icons-material/LoginRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import api from '../../services/api';
import { C, gradientButton, gradientText } from '../../theme/entriviaTheme';
import { secondaryButtonSx } from '../../theme/formStyles';

const TOKEN_KEY = 'entrivia_guard_token';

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

export default function GuardEntryExitPanel() {
  const [logs, setLogs] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [approvedVisitors, setApprovedVisitors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [success, setSuccess] = useState('');

  const [passCode, setPassCode] = useState('');
  const [method, setMethod] = useState('qr_scan');
  const [notes, setNotes] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [manualOpen, setManualOpen] = useState(false);
  const [manualCategory, setManualCategory] = useState('member');
  const [manualSubjectId, setManualSubjectId] = useState('');
  const [manualNotes, setManualNotes] = useState('');

  const request = useCallback((methodName, url, data) => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return api({
      method: methodName,
      url,
      data,
      headers: { Authorization: `Bearer ${token}` },
    });
  }, []);

  const fetchData = useCallback(async () => {
    const [logsRes, hostsRes, visitorsRes] = await Promise.all([
      request('get', '/security-guard/entry-exit'),
      request('get', '/visitors/hosts'),
      request('get', '/security-guard/visitors?status_filter=approved'),
    ]);
    return {
      logs: logsRes.data,
      hosts: hostsRes.data,
      visitors: visitorsRes.data,
    };
  }, [request]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchData();
      setLogs(data.logs);
      setHosts(data.hosts);
      setApprovedVisitors(data.visitors);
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
          setLogs(data.logs);
          setHosts(data.hosts);
          setApprovedVisitors(data.visitors);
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
  }, [fetchData]);

  const handleScanSubmit = async (event) => {
    event.preventDefault();
    const cleaned = passCode.trim();
    if (cleaned.length < 4) {
      setError('Please enter or scan a valid pass code.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await request(
        'post',
        '/security-guard/entry-exit/scan',
        {
          pass_code: cleaned,
          verification_method: method,
          notes: notes.trim() || null,
        }
      );

      setSuccess(response.data.message);
      setPassCode('');
      setNotes('');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();
    if (!manualSubjectId) {
      setDialogError('Please select a person to check in.');
      return;
    }

    let subjectType = 'visitor';
    if (manualCategory === 'member') {
      const selectedMember = hosts.find((h) => h.user_id === manualSubjectId);
      subjectType = selectedMember?.role || 'employee';
    }

    setSaving(true);
    setDialogError('');
    setError('');
    setSuccess('');

    try {
      const response = await request(
        'post',
        '/security-guard/entry-exit/manual-check-in',
        {
          subject_type: subjectType,
          subject_id: manualSubjectId,
          notes: manualNotes.trim() || null,
        }
      );

      setSuccess(response.data.message);
      setManualOpen(false);
      setManualNotes('');
      await loadData();
    } catch (err) {
      setDialogError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCheckOut = async (log) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await request(
        'post',
        `/security-guard/entry-exit/${log.log_id}/check-out`,
        {}
      );
      setSuccess(response.data.message);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesSearch =
        !keyword ||
        [
          log.subject_name,
          log.subject_code,
          log.subject_detail,
          log.pass_code_used,
          log.gate_name,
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
            Entry &amp; Exit Logs
            <Box component="span" sx={gradientText}>
              .
            </Box>
          </Typography>

          <Typography
            sx={{ color: C.muted, fontSize: 12.5, lineHeight: 1.7, mt: 0.8 }}
          >
            Scan QR passes or use manual verification fallback to record
            check-ins and check-outs in real time.
          </Typography>
        </Box>

        <Button
          startIcon={<LoginRoundedIcon />}
          onClick={() => {
            setManualCategory('member');
            setManualSubjectId(hosts[0]?.user_id || '');
            setDialogError('');
            setManualOpen(true);
          }}
          sx={{
            ...secondaryButtonSx,
            px: 2.2,
            py: 1.1,
            borderColor: C.border,
            flexShrink: 0,
          }}
        >
          Manual Check-In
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

      {/* Quick Scan / Pass Entry Bar */}
      <Box component="form" onSubmit={handleScanSubmit} sx={cardSx}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <QrCodeScannerOutlinedIcon sx={{ color: C.yellow }} />
          <Typography sx={{ fontSize: 15, fontWeight: 750 }}>
            Record Entry / Exit by Pass Code
          </Typography>
        </Stack>

        <Grid container spacing={1.5} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Pass Code (ENT-... or VIS-...)"
              value={passCode}
              onChange={(e) => setPassCode(e.target.value)}
              sx={inputSx}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              select
              size="small"
              label="Method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              sx={inputSx}
            >
              <MenuItem value="qr_scan">QR Scan</MenuItem>
              <MenuItem value="manual">Manual Code Entry</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              sx={inputSx}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 2 }}>
            <Button
              type="submit"
              fullWidth
              disabled={saving}
              sx={{ ...gradientButton, py: 1.1, fontSize: 12.5 }}
            >
              {saving ? 'Recording...' : 'Record'}
            </Button>
          </Grid>
        </Grid>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={2}>
        {[
          ['Total Gate Logs', logs.length],
          ['Currently Checked In', checkedInCount],
          ['Checked Out', logs.length - checkedInCount],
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

      {/* Logs List */}
      <Box sx={cardSx}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            placeholder="Search by name, code, pass, or gate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ ...inputSx, minWidth: { md: 280 }, flexGrow: 1 }}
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
        ) : filteredLogs.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <HistoryRoundedIcon sx={{ fontSize: 45, color: C.muted }} />
            <Typography sx={{ fontSize: 13, color: C.muted }}>
              No entry/exit records found.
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
                      {log.subject_name?.charAt(0)?.toUpperCase() || 'E'}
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
                          {log.subject_name}
                        </Typography>

                        <Chip
                          size="small"
                          label={log.subject_type.toUpperCase()}
                          sx={{
                            height: 20,
                            fontSize: 10,
                            fontWeight: 700,
                            bgcolor: 'rgba(255,255,255,0.06)',
                            color: C.muted,
                          }}
                        />
                      </Stack>

                      <Typography sx={{ fontSize: 11.5, color: C.muted, mt: 0.3 }}>
                        Entry: {formatDate(log.entry_time)}
                        {log.exit_time ? ` · Exit: ${formatDate(log.exit_time)}` : ''}
                      </Typography>

                      <Typography sx={{ fontSize: 10.5, color: C.muted, mt: 0.3 }}>
                        {log.gate_name || 'Main Gate'} ·{' '}
                        {log.verification_method === 'qr_scan' ? 'QR Scan' : 'Manual'}
                        {log.subject_detail ? ` · ${log.subject_detail}` : ''}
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
                      label={
                        log.status === 'checked_in'
                          ? 'CHECKED IN'
                          : 'CHECKED OUT'
                      }
                      sx={{
                        height: 24,
                        fontSize: 10.5,
                        fontWeight: 700,
                        bgcolor:
                          log.status === 'checked_in'
                            ? 'rgba(34,197,94,0.12)'
                            : 'rgba(181,181,188,0.14)',
                        color:
                          log.status === 'checked_in' ? '#22C55E' : C.muted,
                      }}
                    />

                    {log.status === 'checked_in' && (
                      <Button
                        size="small"
                        disabled={saving}
                        startIcon={<LogoutRoundedIcon fontSize="small" />}
                        onClick={() => handleCheckOut(log)}
                        sx={{
                          color: C.yellow,
                          textTransform: 'none',
                          fontSize: 12,
                          fontWeight: 650,
                          border: `1px solid ${C.border}`,
                          borderRadius: '8px',
                        }}
                      >
                        Check Out
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>

      {/* Manual Check-In Dialog */}
      <Dialog
        open={manualOpen}
        onClose={() => !saving && setManualOpen(false)}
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
        <Box component="form" onSubmit={handleManualSubmit}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Manual Check-In Fallback
          </DialogTitle>
          <DialogContent>
            {dialogError && (
              <Alert severity="error" sx={{ mb: 2, mt: 0.5 }}>
                {dialogError}
              </Alert>
            )}

            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Person Category"
                value={manualCategory}
                onChange={(e) => {
                  const next = e.target.value;
                  setManualCategory(next);
                  setManualSubjectId(
                    next === 'member'
                      ? hosts[0]?.user_id || ''
                      : approvedVisitors[0]?.visitor_id || ''
                  );
                }}
                sx={inputSx}
              >
                <MenuItem value="member">Member (Employee / Resident)</MenuItem>
                <MenuItem value="visitor">Approved Visitor</MenuItem>
              </TextField>

              <TextField
                select
                fullWidth
                required
                size="small"
                label={
                  manualCategory === 'member'
                    ? 'Select Member'
                    : 'Select Approved Visitor'
                }
                value={manualSubjectId}
                onChange={(e) => setManualSubjectId(e.target.value)}
                sx={inputSx}
              >
                {manualCategory === 'member'
                  ? hosts.map((h) => (
                      <MenuItem key={h.user_id} value={h.user_id}>
                        {h.full_name} ({h.code})
                        {h.detail ? ` — ${h.detail}` : ''}
                      </MenuItem>
                    ))
                  : approvedVisitors.map((v) => (
                      <MenuItem key={v.visitor_id} value={v.visitor_id}>
                        {v.visitor_name} — Host: {v.host_name}
                      </MenuItem>
                    ))}
              </TextField>

              <TextField
                fullWidth
                size="small"
                label="Notes (optional)"
                placeholder="e.g. Verified physical ID"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                sx={inputSx}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button
              onClick={() => setManualOpen(false)}
              disabled={saving}
              sx={{ color: C.muted, textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || !manualSubjectId}
              sx={{ ...gradientButton, px: 2.5 }}
            >
              {saving ? 'Checking In...' : 'Confirm Check-In'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
