import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import AuthLayout from '../components/common/AuthLayout';
import api from '../services/api';
import { C, gradientButton } from '../theme/entriviaTheme';
import { inputSx } from '../theme/formStyles';

const TOKEN_KEY = 'entrivia_guard_token';

export default function SecurityGuardLoginPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/security-guard/login', {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      const token = response.data.access_token;

      if (!token) {
        throw new Error('Access token was not received.');
      }

      sessionStorage.setItem(TOKEN_KEY, token);

      navigate('/guard/dashboard', {
        replace: true,
      });
    } catch (err) {
      sessionStorage.removeItem(TOKEN_KEY);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === 'string'
          ? detail
          : err.response
            ? 'Login failed. Please check your credentials.'
            : 'Unable to complete login. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Security Desk"
      title="Security Guard Login"
      description="Sign in to verify digital QR passes, register walk-in visitors, and manage gate access."
    >
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: '11px',
            bgcolor: 'rgba(255,226,89,0.09)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <SecurityOutlinedIcon
            sx={{
              color: C.yellow,
              fontSize: 23,
            }}
          />
        </Box>

        <Box>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            Sign in to Entrivia
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: C.muted,
            }}
          >
            For office and apartment security guards
          </Typography>
        </Box>
      </Stack>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2.2}>
          <TextField
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            fullWidth
            size="small"
            autoComplete="email"
            disabled={loading}
            sx={inputSx}
          />

          <TextField
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={handleChange}
            required
            fullWidth
            size="small"
            autoComplete="current-password"
            disabled={loading}
            sx={inputSx}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      edge="end"
                      size="small"
                      sx={{ color: C.muted }}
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
          />

          {error && (
            <Alert
              severity="error"
              onClose={() => setError('')}
              sx={{
                fontSize: 12,
                borderRadius: '10px',
              }}
            >
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            fullWidth
            disabled={loading}
            endIcon={!loading && <ArrowForwardRoundedIcon />}
            sx={{
              ...gradientButton,
              py: 1.35,
              fontSize: 13,
            }}
          >
            {loading ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={17} color="inherit" />
                <span>Signing in...</span>
              </Stack>
            ) : (
              'Sign In'
            )}
          </Button>
        </Stack>
      </Box>

      <Stack spacing={1} sx={{ mt: 3, textAlign: 'center' }}>
        <Typography sx={{ fontSize: 12, color: C.muted }}>
          Employee or resident?{' '}
          <Box
            component={Link}
            to="/login"
            sx={{
              color: C.yellow,
              textDecoration: 'none',
              fontWeight: 650,
            }}
          >
            Employee Login
          </Box>
          {' · '}
          <Box
            component={Link}
            to="/resident/login"
            sx={{
              color: C.yellow,
              textDecoration: 'none',
              fontWeight: 650,
            }}
          >
            Resident Login
          </Box>
        </Typography>

        <Typography sx={{ fontSize: 12, color: C.muted }}>
          Organization administrator?{' '}
          <Box
            component={Link}
            to="/admin/login"
            sx={{
              color: C.yellow,
              textDecoration: 'none',
              fontWeight: 650,
            }}
          >
            Admin Login
          </Box>
        </Typography>
      </Stack>
    </AuthLayout>
  );
}
