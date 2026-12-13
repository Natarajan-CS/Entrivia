import { useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';

import api from '../services/api';
import { C, gradientButton } from '../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_org_admin_token';

const colors = {
  card: C.surface || '#1A1A1E',
  elevated: '#252529',
  yellow: C.yellow || '#FFE259',
  muted: C.muted || '#B5B5BC',
  white: C.text || '#FFFFFF',
  border: 'rgba(255,226,89,0.13)',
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

export default function OrganizationNotifications({ organizationType }) {
  const [targetGroup, setTargetGroup] = useState('all_members');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleBroadcast = async (event) => {
    event.preventDefault();
    if (title.trim().length < 2 || message.trim().length < 2) {
      setError('Please enter both a title and a message.');
      return;
    }

    setSending(true);
    setError('');
    setSuccess('');

    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const response = await api.post(
        '/organization-admin/notifications/broadcast',
        {
          target_group: targetGroup,
          title: title.trim(),
          message: message.trim(),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccess(response.data.message);
      setTitle('');
      setMessage('');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to send announcement. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
          Notifications &amp; Announcements
        </Typography>
        <Typography sx={{ fontSize: 12, color: colors.muted, mt: 0.5 }}>
          Broadcast announcements to members and security guards in your
          organization.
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

      <Paper
        component="form"
        onSubmit={handleBroadcast}
        sx={{
          p: 3,
          bgcolor: colors.card,
          border: `1px solid ${colors.border}`,
          borderRadius: 3,
          maxWidth: 720,
        }}
      >
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2.5 }}>
          <CampaignOutlinedIcon sx={{ color: colors.yellow }} />
          <Typography sx={{ fontSize: 16, fontWeight: 800 }}>
            Send Organization Announcement
          </Typography>
        </Stack>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Target Audience"
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value)}
              sx={inputSx}
            >
              <MenuItem value="all_members">
                All Active Members &amp; Security Guards
              </MenuItem>
              {organizationType === 'office' ? (
                <MenuItem value="employees">Employees Only</MenuItem>
              ) : (
                <MenuItem value="residents">Residents Only</MenuItem>
              )}
              <MenuItem value="security_guards">Security Guards Only</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              required
              size="small"
              label="Announcement Title"
              placeholder="e.g. Gate Maintenance Notice"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              sx={inputSx}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              required
              multiline
              minRows={3}
              size="small"
              label="Message"
              placeholder="Write your announcement message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              sx={inputSx}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Button
              type="submit"
              disabled={sending}
              endIcon={<SendRoundedIcon />}
              sx={{ ...gradientButton, px: 3, py: 1.1, fontSize: 13 }}
            >
              {sending ? 'Sending...' : 'Send Notification'}
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
}
