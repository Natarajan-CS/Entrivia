import {
  useEffect,
  useRef,
  useState,
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Drawer,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

import GuardComingSoon from '../components/guard/GuardComingSoon';
import GuardHeader from '../components/guard/GuardHeader';
import GuardOverview from '../components/guard/GuardOverview';
import GuardProfile from '../components/guard/GuardProfile';
import GuardSidebar from '../components/guard/GuardSidebar';
import GuardQrVerification from '../components/guard/GuardQrVerification';
import GuardWalkInVisitors from '../components/guard/GuardWalkInVisitors';
import GuardEntryExitPanel from '../components/guard/GuardEntryExitPanel';
import NotificationsCenter from '../components/common/NotificationsCenter';

import api from '../services/api';
import { C, gradientText } from '../theme/entriviaTheme';

const TOKEN_KEY = 'entrivia_guard_token';
const CURRENT_YEAR = new Date().getFullYear();

const VALID_PAGES = [
  'overview',
  'profile',
  'qr-scanner',
  'walk-in',
  'entry-exit',
  'notifications',
  'settings',
];

export default function SecurityGuardDashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const mainContentRef = useRef(null);

  const [guard, setGuard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [activePage, setActivePage] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) {
      navigate('/guard/login', {
        replace: true,
      });
      return;
    }

    const controller = new AbortController();

    const loadGuardProfile = async () => {
      try {
        const response = await api.get('/auth/security-guard/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const profile = response.data;

        if (
          profile.role !== 'security_guard' ||
          !profile.is_active
        ) {
          throw new Error('Unauthorized security guard account.');
        }

        if (!controller.signal.aborted) {
          setGuard(profile);
          setError('');
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        const status = err.response?.status;

        if (
          status === 401 ||
          status === 403 ||
          err.message === 'Unauthorized security guard account.'
        ) {
          sessionStorage.removeItem(TOKEN_KEY);
          navigate('/guard/login', {
            replace: true,
          });
          return;
        }

        setError(
          'Unable to load your security guard profile. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadGuardProfile();

    return () => {
      controller.abort();
    };
  }, [navigate, retryCount]);

  useEffect(() => {
    mainContentRef.current?.scrollTo({
      top: 0,
      behavior: 'instant',
    });
  }, [activePage]);

  const handlePageChange = (page) => {
    if (!VALID_PAGES.includes(page)) return;
    setActivePage(page);
    setMobileOpen(false);
  };

  const handleSidebarToggle = () => {
    setCollapsed((previous) => !previous);
  };

  const handleMobileOpen = () => {
    setMobileOpen(true);
  };

  const handleMobileClose = () => {
    setMobileOpen(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setGuard(null);
    setMobileOpen(false);
    navigate('/guard/login', {
      replace: true,
    });
  };

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRetryCount((previous) => previous + 1);
  };

  const renderActivePage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <GuardOverview
            guard={guard}
            onPageChange={handlePageChange}
          />
        );

      case 'profile':
        return <GuardProfile guard={guard} />;

      case 'qr-scanner':
        return <GuardQrVerification />;

      case 'walk-in':
        return <GuardWalkInVisitors />;

      case 'entry-exit':
        return <GuardEntryExitPanel />;

      case 'notifications':
        return (
          <NotificationsCenter
            tokenKey={TOKEN_KEY}
            workspaceLabel="Security Desk"
          />
        );

      case 'settings':
        return (
          <GuardComingSoon
            activePage={activePage}
            onPageChange={handlePageChange}
          />
        );

      default:
        return (
          <GuardOverview
            guard={guard}
            onPageChange={handlePageChange}
          />
        );
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100dvh',
          bgcolor: C.background,
          color: C.text,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3,
        }}
      >
        <Stack spacing={2.5} alignItems="center">
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography
              sx={{
                ...gradientText,
                fontSize: 36,
                fontWeight: 850,
                lineHeight: 1,
              }}
            >
              E
            </Typography>

            <Typography
              sx={{
                fontSize: 25,
                fontWeight: 750,
                letterSpacing: '-0.04em',
              }}
            >
              Entrivia
            </Typography>
          </Stack>

          <CircularProgress
            size={28}
            thickness={3}
            sx={{ color: C.yellow }}
          />

          <Typography sx={{ color: C.muted, fontSize: 12 }}>
            Loading security desk...
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (error || !guard) {
    return (
      <Box
        sx={{
          minHeight: '100dvh',
          bgcolor: C.background,
          color: C.text,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3,
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 420,
            bgcolor: C.surface,
            border: `1px solid ${C.border}`,
            borderRadius: '14px',
            p: 3,
          }}
        >
          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 750,
              mb: 1,
            }}
          >
            Unable to load security desk
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: C.muted,
              lineHeight: 1.8,
              mb: 2.5,
            }}
          >
            We couldn&apos;t retrieve your security guard profile.
          </Typography>

          <Alert
            severity="error"
            sx={{
              mb: 2.5,
              fontSize: 12,
              borderRadius: '8px',
            }}
          >
            {error || 'Security guard information is unavailable.'}
          </Alert>

          <Stack spacing={1.2}>
            <Button
              fullWidth
              onClick={handleRetry}
              startIcon={<RefreshRoundedIcon />}
              sx={{
                py: 1.1,
                color: '#0D0D0F',
                background: C.gradient,
                borderRadius: '8px',
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'none',

                '&:hover': {
                  opacity: 0.9,
                },
              }}
            >
              Try Again
            </Button>

            <Button
              fullWidth
              onClick={handleLogout}
              startIcon={<ArrowBackRoundedIcon />}
              sx={{
                py: 1,
                color: C.muted,
                fontSize: 12,
                textTransform: 'none',

                '&:hover': {
                  color: C.yellow,
                },
              }}
            >
              Back to Login
            </Button>
          </Stack>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        bgcolor: C.background,
        color: C.text,
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          flexShrink: 0,
        }}
      >
        <GuardSidebar
          activePage={activePage}
          onPageChange={handlePageChange}
          collapsed={collapsed}
          onToggle={handleSidebarToggle}
          onLogout={handleLogout}
        />
      </Box>

      <Drawer
        variant="temporary"
        anchor="left"
        open={isMobile && mobileOpen}
        onClose={handleMobileClose}
        slotProps={{
          paper: {
            sx: {
              width: 236,
              maxWidth: '85vw',
              bgcolor: C.surface,
              color: C.text,
              borderRight: `1px solid ${C.border}`,
              backgroundImage: 'none',
              overflowX: 'hidden',
            },
          },
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
        }}
      >
        <GuardSidebar
          activePage={activePage}
          onPageChange={handlePageChange}
          collapsed={false}
          onToggle={handleMobileClose}
          onLogout={handleLogout}
        />
      </Drawer>

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <GuardHeader
          guard={guard}
          activePage={activePage}
          onMenuClick={handleMobileOpen}
          onPageChange={handlePageChange}
          onLogout={handleLogout}
        />

        <Box
          component="main"
          ref={mainContentRef}
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          sx={{
            flex: '1 1 0',
            minHeight: 0,
            minWidth: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            overscrollBehavior: 'contain',
            touchAction: 'pan-y',
            scrollBehavior: 'auto',

            scrollbarWidth: 'thin',
            scrollbarColor: '#38383E transparent',

            '&::-webkit-scrollbar': {
              width: 6,
            },

            '&::-webkit-scrollbar-track': {
              bgcolor: 'transparent',
            },

            '&::-webkit-scrollbar-thumb': {
              bgcolor: '#38383E',
              borderRadius: '10px',
            },

            '&::-webkit-scrollbar-thumb:hover': {
              bgcolor: '#55555D',
            },
          }}
        >
          <Box
            sx={{
              width: '100%',
              maxWidth: 1440,
              mx: 'auto',
              boxSizing: 'border-box',
              px: { xs: 1.5, sm: 2.5, md: 3, xl: 4 },
              py: { xs: 2.5, md: 3 },
            }}
          >
            {renderActivePage()}
          </Box>

          <Box sx={{ px: 3, py: 2.5, textAlign: 'center' }}>
            <Typography sx={{ fontSize: 10.5, color: C.muted }}>
              © {CURRENT_YEAR} Entrivia. Security Desk.
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
