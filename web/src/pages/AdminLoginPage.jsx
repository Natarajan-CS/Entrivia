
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

export default function AdminLoginPage() {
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
      // 1. Authenticate Organization Admin
      const loginResponse = await axios.post(
        `${API_URL}/auth/organization-admin/login`,
        {
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }
      );

      const token = loginResponse.data.access_token;

      // 2. Fetch authenticated admin profile
      const profileResponse = await axios.get(
        `${API_URL}/auth/organization-admin/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const admin = profileResponse.data;

      // 3. Confirm the correct role and active organization
      if (
        admin.role !== 'org_admin' ||
        admin.organization_status !== 'active'
      ) {
        throw new Error(
          'Organization Admin access is not available.'
        );
      }

      // 4. Save development session
      sessionStorage.setItem(
        'entrivia_org_admin_token',
        token
      );

      sessionStorage.setItem(
        'entrivia_org_admin_profile',
        JSON.stringify(admin)
      );

      // 5. Redirect to dashboard
      navigate('/dashboard', { replace: true });

    } catch (err) {
      sessionStorage.removeItem('entrivia_org_admin_token');
      sessionStorage.removeItem('entrivia_org_admin_profile');

      let errorMessage = 'Login failed. Please try again.';

      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          errorMessage =
            'Invalid credentials or inactive organization.';
        } else if (err.response?.status === 403) {
          errorMessage =
            'You are not authorized to access this dashboard.';
        } else if (!err.response) {
          errorMessage =
            'Cannot connect to the server. Check FastAPI.';
        } else {
          errorMessage =
            err.response?.data?.detail ||
            'Something went wrong during login.';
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
      eyebrow="Organization management"
      title="Admin Login"
      description="Access your organization's dashboard to manage people, approvals and security."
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
            sx={{ color: C.amber, fontSize: 23 }}
          />
        </Box>

        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
            Organization Admin
          </Typography>

          <Typography sx={{ fontSize: 12, color: C.muted }}>
            Authorized administrators only
          </Typography>
        </Box>
      </Stack>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2.2}>
          <TextField
            label="Admin Email Address"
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
              loading ? null : <ArrowForwardRoundedIcon />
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
              'Access Dashboard'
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
          User Login
        </Box>
      </Typography>
    </AuthLayout>
  );
}
