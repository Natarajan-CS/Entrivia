import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';

import api from '../../services/api';
import { C, gradientText } from '../../theme/entriviaTheme';
import { secondaryButtonSx } from '../../theme/formStyles';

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

function formatCategory(category) {
  if (!category) return 'System';
  return String(category)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export default function NotificationsCenter({
  tokenKey,
  workspaceLabel = 'Workspace',
}) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const request = useCallback(
    (method, url, data) => {
      const token = sessionStorage.getItem(tokenKey);
      return api({
        method,
        url,
        data,
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    [tokenKey]
  );

  const fetchNotifications = useCallback(async () => {
    const response = await request('get', '/notifications/me');
    return response.data;
  }, [request]);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const data = await fetchNotifications();
        if (!cancelled) {
          setNotifications(data);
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
  }, [fetchNotifications]);

  const handleMarkRead = async (notificationId) => {
    setSaving(true);
    setError('');
    try {
      await request('post', `/notifications/${notificationId}/read`, {});
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAllRead = async () => {
    setSaving(true);
    setError('');
    try {
      await request('post', '/notifications/me/read-all', {});
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const filtered = useMemo(() => {
    if (filter === 'unread') {
      return notifications.filter((n) => !n.is_read);
    }
    return notifications;
  }, [notifications, filter]);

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
            Notifications
            <Box component="span" sx={gradientText}>
              .
            </Box>
          </Typography>

          <Typography
            sx={{ color: C.muted, fontSize: 12.5, lineHeight: 1.7, mt: 0.8 }}
          >
            Stay updated on visitor arrivals, approvals, gate check-ins, and
            organization announcements.
          </Typography>
        </Box>

        {unreadCount > 0 && (
          <Button
            startIcon={<DoneAllRoundedIcon />}
            disabled={saving}
            onClick={handleMarkAllRead}
            sx={{
              ...secondaryButtonSx,
              px: 2.2,
              py: 1.1,
              borderColor: C.border,
              color: C.yellow,
              flexShrink: 0,
            }}
          >
            Mark All Read ({unreadCount})
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Box sx={cardSx}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ mb: 3 }}
        >
          <TextField
            select
            size="small"
            label="Filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            sx={{ ...inputSx, minWidth: 160 }}
          >
            <MenuItem value="all">All ({notifications.length})</MenuItem>
            <MenuItem value="unread">Unread ({unreadCount})</MenuItem>
          </TextField>

          <Tooltip title="Refresh notifications">
            <IconButton onClick={loadNotifications} sx={{ color: C.yellow }}>
              <RefreshOutlinedIcon />
            </IconButton>
          </Tooltip>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: C.yellow }} />
          </Box>
        ) : filtered.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }}>
            <NotificationsNoneOutlinedIcon
              sx={{ fontSize: 45, color: C.muted }}
            />
            <Typography sx={{ fontSize: 13, color: C.muted }}>
              {filter === 'unread'
                ? 'You have no unread notifications.'
                : 'No notifications yet.'}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            {filtered.map((item) => (
              <Paper
                key={item.notification_id}
                sx={{
                  p: 2,
                  bgcolor: item.is_read ? '#1E1E22' : '#25252B',
                  border: `1px solid ${
                    item.is_read ? C.border : 'rgba(255,226,89,0.35)'
                  }`,
                  borderRadius: '11px',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1.5}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>
                        {item.title}
                      </Typography>

                      <Chip
                        size="small"
                        label={formatCategory(item.category)}
                        sx={{
                          height: 20,
                          fontSize: 10,
                          fontWeight: 700,
                          bgcolor: 'rgba(255,226,89,0.1)',
                          color: C.yellow,
                        }}
                      />

                      {!item.is_read && (
                        <Chip
                          size="small"
                          label="NEW"
                          sx={{
                            height: 20,
                            fontSize: 9.5,
                            fontWeight: 800,
                            bgcolor: 'rgba(34,197,94,0.14)',
                            color: '#22C55E',
                          }}
                        />
                      )}
                    </Stack>

                    <Typography
                      sx={{
                        fontSize: 12,
                        color: C.text,
                        mt: 0.7,
                        lineHeight: 1.6,
                      }}
                    >
                      {item.message}
                    </Typography>

                    <Typography
                      sx={{ fontSize: 10.5, color: C.muted, mt: 0.6 }}
                    >
                      {formatDate(item.created_at)}
                    </Typography>
                  </Box>

                  {!item.is_read && (
                    <Tooltip title="Mark as read">
                      <IconButton
                        size="small"
                        disabled={saving}
                        onClick={() => handleMarkRead(item.notification_id)}
                        sx={{ color: C.yellow }}
                      >
                        <MarkEmailReadOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
