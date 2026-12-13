
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  IconButton,
  InputAdornment,
  Alert,
  CircularProgress,
} from '@mui/material';

import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';

import AuthLayout from '../components/common/AuthLayout';
import { C, gradientButton } from '../theme/entriviaTheme';
import { inputSx } from '../theme/formStyles';

import api from '../services/api';

export default function LoginPage() {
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
      const response = await api.post('/auth/employee/login', {
        email: form.email.trim(),
        password: form.password,
      });

      const token = response.data.access_token;

      if (!token) {
        throw new Error('Access token was not received.');
      }

      sessionStorage.setItem(
        'entrivia_employee_token',
        token
      );

      navigate('/employee/dashboard', {
        replace: true,
      });

    } catch (err) {
      sessionStorage.removeItem('entrivia_employee_token');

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
      eyebrow="Welcome back"
      title="User Login"
      description="Sign in to manage your access passes, visitor requests and approvals."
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
          <PersonOutlineRoundedIcon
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
            For registered employees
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
                        <VisibilityOffOutlinedIcon
                          fontSize="small"
                        />
                      ) : (
                        <VisibilityOutlinedIcon
                          fontSize="small"
                        />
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
            endIcon={
              !loading && <ArrowForwardRoundedIcon />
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
                  size={17}
                  color="inherit"
                />
                <span>Signing in...</span>
              </Stack>
            ) : (
              'Sign In'
            )}
          </Button>
        </Stack>
      </Box>

      <Stack spacing={1} sx={{ mt: 3, textAlign: 'center' }}>
        <Typography
          sx={{
            fontSize: 12,
            color: C.muted,
          }}
        >
          Apartment resident?{' '}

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

        <Typography
          sx={{
            fontSize: 12,
            color: C.muted,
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
      </Stack>
    </AuthLayout>
  );
}
