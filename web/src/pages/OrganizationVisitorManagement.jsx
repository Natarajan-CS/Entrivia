import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Avatar,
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

import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import api from '../services/api';
import { C } from '../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_org_admin_token';

const colors = {
  card: C.surface || '#1A1A1E',
  elevated: '#252529',
  yellow: C.yellow || '#FFE259',
  orange: C.orange || '#FF6A00',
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

export default function OrganizationVisitorManagement() {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const request = useCallback((method, url, data) => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return api({
      method,
      url,
      data,
      headers: { Authorization: `Bearer ${token}` },
    });
  }, []);

  const fetchVisitors = useCallback(async () => {
    const response = await request('get', '/organization-admin/visitors');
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
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [fetchVisitors]);

  const handleAction = async (visitor, action) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await request('post', `/visitors/${visitor.visitor_id}/${action}`, {});
      setSuccess(`Visitor ${visitor.visitor_name} ${action}d successfully.`);
      await loadVisitors();
    } catch (err) {
      setError(getErrorMessage(err));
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
      const matchesType =
        typeFilter === 'all' || visitor.visit_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [visitors, search, statusFilter, typeFilter]);

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
          Visitor Management
        </Typography>
        <Typography sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}>
          Monitor pre-registered and walk-in visitors across your organization.
        </Typography>
      </Box>

      {success && (
        <Alert severity="success" onClose={() => setSuccess('')} sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          ['Total Visitors', visitors.length],
          [
            'Pending Approvals',
            visitors.filter((v) => v.status === 'pending').length,
          ],
          [
            'Approved Passes',
            visitors.filter((v) => v.status === 'approved').length,
          ],
          [
            'Walk-In Visits',
            visitors.filter((v) => v.visit_type === 'walk_in').length,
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
            placeholder="Search by visitor, host, flat/dept, or pass code..."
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
              sx={{ ...inputSx, minWidth: 145 }}
            >
              <MenuItem value="all">All Types</MenuItem>
              <MenuItem value="pre_registered">Pre-Registered</MenuItem>
              <MenuItem value="walk_in">Walk-In</MenuItem>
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
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="checked_in">Checked In</MenuItem>
              <MenuItem value="checked_out">Checked Out</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </TextField>

            <Tooltip title="Refresh visitors">
              <IconButton onClick={loadVisitors} sx={{ color: colors.yellow }}>
                <RefreshOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: colors.yellow }} />
          </Box>
        ) : filteredVisitors.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <PeopleOutlinedIcon sx={{ fontSize: 45, color: colors.muted }} />
            <Typography sx={{ fontSize: 13 }}>No visitors found.</Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filteredVisitors.map((visitor) => (
              <Paper
                key={visitor.visitor_id}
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
                      {visitor.visitor_name?.charAt(0)?.toUpperCase() || 'V'}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>
                        {visitor.visitor_name} · {visitor.visitor_phone}
                      </Typography>

                      <Typography sx={{ fontSize: 11, color: colors.muted }}>
                        Host: {visitor.host_name}
                        {visitor.host_detail ? ` (${visitor.host_detail})` : ''}
                        {' · '}
                        {visitor.purpose}
                      </Typography>

                      <Typography
                        sx={{ fontSize: 10.5, color: colors.muted, mt: 0.4 }}
                      >
                        {visitor.visit_type === 'pre_registered'
                          ? 'Pre-Registered'
                          : 'Walk-In'}
                        {' · '}
                        Created: {formatDate(visitor.created_at)}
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
                        fontSize: 10.5,
                        fontWeight: 700,
                        bgcolor:
                          visitor.status === 'approved'
                            ? 'rgba(74,222,128,0.1)'
                            : visitor.status === 'pending'
                              ? 'rgba(255,226,89,0.1)'
                              : 'rgba(255,106,0,0.1)',
                        color:
                          visitor.status === 'approved'
                            ? colors.green
                            : visitor.status === 'pending'
                              ? colors.yellow
                              : colors.orange,
                      }}
                    />

                    {visitor.status === 'pending' && (
                      <>
                        <Tooltip title="Approve">
                          <IconButton
                            size="small"
                            disabled={saving}
                            onClick={() => handleAction(visitor, 'approve')}
                            sx={{ color: colors.green }}
                          >
                            <CheckCircleOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Reject">
                          <IconButton
                            size="small"
                            disabled={saving}
                            onClick={() => handleAction(visitor, 'reject')}
                            sx={{ color: colors.orange }}
                          >
                            <CancelOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
