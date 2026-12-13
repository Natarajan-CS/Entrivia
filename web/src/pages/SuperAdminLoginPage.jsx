
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  IconButton,
  InputAdornment,
  CircularProgress,
} from '@mui/material';

import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';

import AuthLayout from '../components/common/AuthLayout';
import { C, gradientButton } from '../theme/entriviaTheme';
import { inputSx } from '../theme/formStyles';

import { API_URL } from '../services/api';

export default function SuperAdminLoginPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

    setLoading(true);
    setError('');

    try {
      // Step 1: Authenticate Super Admin
      const loginResponse = await axios.post(
        `${API_URL}/auth/super-admin/login`,
        {
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }
      );

      const token = loginResponse.data.access_token;

      if (!token) {
        throw new Error('Authentication token was not received.');
      }

      // Step 2: Verify Super Admin profile
      const profileResponse = await axios.get(
        `${API_URL}/auth/super-admin/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const admin = profileResponse.data;

      if (admin.role !== 'super_admin') {
        throw new Error('Super Admin access required.');
      }

      // Step 3: Save separate Super Admin session
      sessionStorage.setItem(
        'entrivia_super_admin_token',
        token
      );

      // Step 4: Redirect to Super Admin Dashboard
      navigate('/super-admin', { replace: true });

    } catch (err) {
      sessionStorage.removeItem(
        'entrivia_super_admin_token'
      );

      let errorMessage = 'Login failed. Please try again.';

      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          errorMessage = 'Invalid email or password.';
        } else if (err.response?.status === 403) {
          errorMessage = 'Super Admin access denied.';
        } else if (!err.response) {
          errorMessage =
            'Cannot connect to FastAPI. Check the backend server.';
        } else {
          const detail = err.response?.data?.detail;

          errorMessage =
            typeof detail === 'string'
              ? detail
              : 'Something went wrong during login.';
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Platform administration"
      title="Super Admin Login"
      description="Sign in to manage organization registrations and Entrivia platform operations."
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
            bgcolor: 'rgba(255,154,50,0.1)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <AdminPanelSettingsOutlinedIcon
            sx={{
              color: C.amber,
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
            Platform Super Admin
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: C.muted,
            }}
          >
            Authorized platform administrators only
          </Typography>
        </Box>
      </Stack>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2.2}>
          <TextField
            label="Super Admin Email"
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
                      size="small"
                      edge="end"
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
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
            >
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            fullWidth
            disabled={loading}
            endIcon={
              loading
                ? null
                : <ArrowForwardRoundedIcon />
            }
            sx={{
              ...gradientButton,
              py: 1.35,
              fontSize: 13,
            }}
          >
            {loading ? (
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <CircularProgress
                  size={18}
                  color="inherit"
                />
                <span>Signing In...</span>
              </Stack>
            ) : (
              'Access Platform Dashboard'
            )}
          </Button>
        </Stack>
      </Box>

      <Typography
        sx={{
          textAlign: 'center',
          color: C.muted,
          fontSize: 12,
          mt: 3,
        }}
      >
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
    </AuthLayout>
  );
}
