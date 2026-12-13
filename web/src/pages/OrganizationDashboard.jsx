
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, useReducedMotion } from 'motion/react';

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Drawer,
  Grid,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';


import { C } from '../theme/entriviaTheme';
import EmployeeManagement from './EmployeeManagement';
import FlatManagement from './FlatManagement';
import ResidentManagement from './ResidentManagement';
import SecurityGuardManagement from './SecurityGuardManagement';
import OrganizationVisitorManagement from './OrganizationVisitorManagement';
import OrganizationEntryExitLogs from './OrganizationEntryExitLogs';
import OrganizationNotifications from './OrganizationNotifications';

import { API_URL } from '../services/api';

const TOKEN_KEY = 'entrivia_org_admin_token';
const PROFILE_KEY = 'entrivia_org_admin_profile';

const sidebarWidth = 250;

const theme = {
  bg: C.bg || '#0D0D0F',
  sidebar: '#141416',
  card: C.card || '#1A1A1E',
  elevated: '#252529',
  yellow: C.yellow || '#FFE259',
  orange: C.orange || '#FF6A00',
  muted: C.muted || '#B5B5BC',
  white: '#FFFFFF',
  border: 'rgba(255,226,89,0.13)',
  gradient:
    'linear-gradient(110deg, #FFE259 0%, #FF9A32 50%, #FF6A00 100%)',
};

const demoStats = [
  {
    title: 'Total Members',
    value: '248',
    description: 'Sample member count',
    icon: <GroupsOutlinedIcon />,
  },
  {
    title: 'Visitors Today',
    value: '36',
    description: 'Sample visitor count',
    icon: <PeopleOutlinedIcon />,
  },
  {
    title: 'Pending Approvals',
    value: '07',
    description: 'Sample pending requests',
    icon: <AccessTimeOutlinedIcon />,
  },
  {
    title: 'Verified Entries',
    value: '124',
    description: 'Sample entry count',
    icon: <QrCodeScannerOutlinedIcon />,
  },
];

const demoVisitors = [
  {
    id: 1,
    name: 'Priya Sharma',
    purpose: 'Guest Visit',
    time: '11:15 AM',
    status: 'Pending',
  },
  {
    id: 2,
    name: 'Rahul Das',
    purpose: 'Delivery',
    time: '12:05 PM',
    status: 'Checked In',
  },
  {
    id: 3,
    name: 'Meera Nair',
    purpose: 'Appointment',
    time: '01:20 PM',
    status: 'Approved',
  },
];

const demoAccessSummary = [
  { label: 'Approved Requests', value: 82 },
  { label: 'QR Verifications', value: 91 },
  { label: 'Completed Visits', value: 76 },
];

function AnimatedCard({ children, delay = 0 }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.4,
        delay: reduceMotion ? 0 : delay,
      }}
      style={{ height: '100%' }}
    >
      {children}
    </motion.div>
  );
}

function getOrganizationIcon(type) {
  return type === 'apartment' ? (
    <ApartmentOutlinedIcon />
  ) : (
    <BusinessOutlinedIcon />
  );
}

export default function OrganizationDashboard() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('Overview');

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const validateSession = async () => {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        navigate('/admin/login', { replace: true });
        return;
      }

      try {
        const response = await axios.get(
          `${API_URL}/auth/organization-admin/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const profile = response.data;

        if (
          profile.role !== 'org_admin' ||
          profile.organization_status !== 'active' ||
          !profile.organization_id
        ) {
          throw new Error('Access denied.');
        }

        if (!cancelled) {
          setAdmin(profile);
          sessionStorage.setItem(
            PROFILE_KEY,
            JSON.stringify(profile)
          );
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;

        if (axios.isAxiosError(err) && !err.response) {
          setError(
            'Unable to connect to FastAPI. Please check that the backend is running.'
          );
          setLoading(false);
          return;
        }

        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(PROFILE_KEY);
        navigate('/admin/login', { replace: true });
      }
    };

    validateSession();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(PROFILE_KEY);
    setAdmin(null);
    navigate('/admin/login', { replace: true });
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: theme.bg,
          color: theme.white,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Stack spacing={2} alignItems="center">
          <CircularProgress sx={{ color: theme.yellow }} />
          <Typography sx={{ fontSize: 13 }}>
            Verifying administrator session...
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (error || !admin) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: theme.bg,
          display: 'grid',
          placeItems: 'center',
          p: 3,
        }}
      >
        <Stack spacing={2} sx={{ maxWidth: 440 }}>
          <Alert severity="error">
            {error || 'Unable to verify your session.'}
          </Alert>

          <Button
            variant="outlined"
            onClick={() => window.location.reload()}
            sx={{ color: theme.yellow }}
          >
            Retry Connection
          </Button>

          <Button
            onClick={handleLogout}
            sx={{ color: theme.muted }}
          >
            Return to Admin Login
          </Button>
        </Stack>
      </Box>
    );
  }

  const organizationName = admin.organization_name;

  const organizationType =
    admin.organization_type === 'apartment'
      ? 'Apartment'
      : 'Office';

  const adminInitial =
    admin.full_name?.charAt(0)?.toUpperCase() || 'A';

  const isApartment = admin.organization_type === 'apartment';

  const navigation = [
    {
      label: 'Overview',
      icon: <DashboardOutlinedIcon />,
    },
    ...(isApartment
      ? [
          {
            label: 'Flats',
            icon: <MeetingRoomOutlinedIcon />,
          },
          {
            label: 'Residents',
            icon: <GroupsOutlinedIcon />,
          },
        ]
      : [
          {
            label: 'Members',
            icon: <GroupsOutlinedIcon />,
          },
        ]),
    {
      label: 'Security Guards',
      icon: <SecurityOutlinedIcon />,
    },
    {
      label: 'Visitors',
      icon: <PeopleOutlinedIcon />,
    },
    {
      label: 'Gate Access',
      icon: <QrCodeScannerOutlinedIcon />,
    },
    {
      label: 'Reports',
      icon: <AssessmentOutlinedIcon />,
    },
    {
      label: 'Notifications',
      icon: <NotificationsNoneOutlinedIcon />,
    },
    {
      label: 'Settings',
      icon: <SettingsOutlinedIcon />,
    },
  ];

  const sidebar = (
    <Box
      sx={{
        height: '100%',
        bgcolor: theme.sidebar,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ px: 3, py: 3 }}>
        <Typography
          component={RouterLink}
          to="/"
          sx={{
            textDecoration: 'none',
            color: theme.white,
            fontSize: 23,
            fontWeight: 800,
          }}
        >
          Entrivia
          <Box component="span" sx={{ color: theme.yellow }}>
            .
          </Box>
        </Typography>

        <Typography
          sx={{
            color: theme.muted,
            fontSize: 11,
            mt: 0.5,
          }}
        >
          Organization Management
        </Typography>
      </Box>

      <Divider sx={{ borderColor: theme.border }} />

      <Box sx={{ px: 2, py: 2 }}>
        <Paper
          sx={{
            p: 1.7,
            bgcolor: theme.card,
            border: `1px solid ${theme.border}`,
            borderRadius: 2.5,
          }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
          >
            <Box
              sx={{
                color: theme.yellow,
                display: 'flex',
              }}
            >
              {getOrganizationIcon(admin.organization_type)}
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{
                  color: theme.white,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {organizationName}
              </Typography>

              <Typography
                sx={{
                  color: theme.muted,
                  fontSize: 11,
                }}
              >
                {organizationType}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Box>

      <List
        data-lenis-prevent=""
        data-lenis-prevent-wheel=""
        sx={{
          px: 1.5,
          py: 1,
          flex: '1 1 0',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          overscrollBehavior: 'contain',
          touchAction: 'pan-y',
          scrollbarWidth: 'thin',
          scrollbarColor: '#38383E transparent',
          '&::-webkit-scrollbar': {
            width: 5,
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            background: '#38383E',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: '#55555D',
          },
        }}
      >
        {navigation.map((item) => (
          <ListItemButton
            key={item.label}
            selected={activeNav === item.label}
            onClick={() => {
              setActiveNav(item.label);
              setMobileOpen(false);
            }}
            sx={{
              borderRadius: 2,
              mb: 0.6,
              py: 1.1,
              color: theme.muted,
              '& .MuiListItemIcon-root': {
                color: 'inherit',
                minWidth: 38,
              },
              '&.Mui-selected': {
                bgcolor: 'rgba(255,226,89,0.1)',
                color: theme.yellow,
              },
              '&.Mui-selected:hover': {
                bgcolor: 'rgba(255,226,89,0.14)',
              },
              '&:hover': {
                bgcolor: 'rgba(255,226,89,0.06)',
                color: theme.white,
              },
            }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              primaryTypographyProps={{
                fontSize: 12.5,
                fontWeight: 600,
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Divider sx={{ borderColor: theme.border }} />

      <Box sx={{ p: 2 }}>
        <Stack
          direction="row"
          spacing={1.2}
          alignItems="center"
          sx={{ mb: 2 }}
        >
          <Avatar
            sx={{
              width: 34,
              height: 34,
              bgcolor: 'rgba(255,226,89,0.13)',
              color: theme.yellow,
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            {adminInitial}
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                color: theme.white,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {admin.full_name}
            </Typography>

            <Typography
              sx={{
                color: theme.muted,
                fontSize: 10,
              }}
            >
              {admin.is_primary_admin
                ? 'Primary Admin'
                : 'Organization Admin'}
            </Typography>
          </Box>
        </Stack>

        <Button
          fullWidth
          onClick={handleLogout}
          startIcon={<LogoutOutlinedIcon />}
          sx={{
            justifyContent: 'flex-start',
            color: theme.muted,
            textTransform: 'none',
            fontSize: 12,
            borderRadius: 2,
            '&:hover': {
              bgcolor: 'rgba(255,106,0,0.1)',
              color: theme.orange,
            },
          }}
        >
          Logout
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: theme.bg,
        color: theme.white,
      }}
    >
      {/* Desktop Sidebar */}
      <Box
        sx={{
          width: sidebarWidth,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          borderRight: `1px solid ${theme.border}`,
        }}
      >
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            height: '100dvh',
          }}
        >
          {sidebar}
        </Box>
      </Box>

      {/* Mobile Sidebar */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { md: 'none' } }}
        slotProps={{
          paper: {
            sx: {
              width: sidebarWidth,
              height: '100dvh',
              bgcolor: theme.sidebar,
              overflow: 'hidden',
            },
          },
        }}
      >
        {sidebar}
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: 2,
            bgcolor: theme.sidebar,
            borderBottom: `1px solid ${theme.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          <IconButton
            onClick={() => setMobileOpen(true)}
            sx={{
              display: { md: 'none' },
              color: theme.yellow,
            }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1 }}>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: { xs: 15, md: 18 },
              }}
            >
              {(
                {
                  Overview: 'Organization Dashboard',
                  Members: 'Member Management',
                  Flats: 'Flat Management',
                  Residents: 'Resident Management',
                  'Security Guards': 'Security Guard Management',
                }[activeNav] || activeNav
              )}
            </Typography>

            <Typography
              sx={{
                color: theme.muted,
                fontSize: 11,
              }}
            >
              {organizationName}
            </Typography>
          </Box>

          <Chip
            size="small"
            label="Active"
            icon={
              <CheckCircleOutlinedIcon
                sx={{ color: '#4ADE80 !important' }}
              />
            }
            sx={{
              display: { xs: 'none', sm: 'flex' },
              bgcolor: 'rgba(74,222,128,0.08)',
              color: '#4ADE80',
              fontWeight: 700,
            }}
          />

          <IconButton
            aria-label="Notifications"
            onClick={() => setActiveNav('Notifications')}
            sx={{ color: activeNav === 'Notifications' ? theme.yellow : theme.muted }}
          >
            <NotificationsNoneOutlinedIcon />
          </IconButton>

          <Avatar
            sx={{
              width: 36,
              height: 36,
              bgcolor: 'rgba(255,226,89,0.13)',
              color: theme.yellow,
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            {adminInitial}
          </Avatar>
        </Box>

        <Container maxWidth="xl" sx={{ py: 3 }}>
          {activeNav === 'Members' && admin.organization_type === 'office' ? (
            <EmployeeManagement />
          ) : activeNav === 'Flats' && isApartment ? (
            <FlatManagement />
          ) : activeNav === 'Residents' && isApartment ? (
            <ResidentManagement />
          ) : activeNav === 'Security Guards' ? (
            <SecurityGuardManagement />
          ) : activeNav === 'Visitors' ? (
            <OrganizationVisitorManagement />
          ) : activeNav === 'Gate Access' ? (
            <OrganizationEntryExitLogs />
          ) : activeNav === 'Notifications' ? (
            <OrganizationNotifications
              organizationType={admin.organization_type}
            />
          ) : activeNav === 'Overview' ? (
            <>
              {/* Welcome Section */}
              <AnimatedCard>
                <Paper
                  sx={{
                    p: { xs: 2.5, md: 3 },
                    mb: 3,
                    bgcolor: theme.card,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 3,
                    background:
                      'linear-gradient(120deg, #1A1A1E 20%, #302315 100%)',
                  }}
                >
                  <Stack
                    direction={{
                      xs: 'column',
                      sm: 'row',
                    }}
                    spacing={2}
                    alignItems={{
                      xs: 'flex-start',
                      sm: 'center',
                    }}
                    justifyContent="space-between"
                  >
                    <Box>
                      <Typography
                        sx={{
                          color: theme.yellow,
                          fontSize: 10,
                          fontWeight: 800,
                          letterSpacing: 1.5,
                          mb: 1,
                        }}
                      >
                        ORGANIZATION OVERVIEW
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: { xs: 20, md: 25 },
                          fontWeight: 800,
                          mb: 1,
                        }}
                      >
                        Welcome, {admin.full_name}
                      </Typography>

                      <Typography
                        sx={{
                          color: theme.muted,
                          fontSize: 12,
                        }}
                      >
                        Manage {organizationName} from
                        your Entrivia dashboard.
                      </Typography>
                    </Box>

                    <Chip
                      icon={getOrganizationIcon(
                        admin.organization_type
                      )}
                      label={organizationType}
                      sx={{
                        bgcolor: 'rgba(255,226,89,0.1)',
                        color: theme.yellow,
                        border: `1px solid ${theme.border}`,
                        fontWeight: 700,
                        '& .MuiChip-icon': {
                          color: theme.yellow,
                        },
                      }}
                    />
                  </Stack>
                </Paper>
              </AnimatedCard>

              {/* Administrator Details */}
              <AnimatedCard delay={0.05}>
                <Paper
                  sx={{
                    p: 2.5,
                    mb: 3,
                    bgcolor: theme.card,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 3,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{ mb: 2 }}
                  >
                    <AdminPanelSettingsOutlinedIcon
                      sx={{ color: theme.yellow }}
                    />

                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 800,
                      }}
                    >
                      Administrator Details
                    </Typography>
                  </Stack>

                  <Grid container spacing={2}>
                    {[
                      ['Admin Name', admin.full_name],
                      ['Email', admin.email],
                      [
                        'Admin Role',
                        admin.is_primary_admin
                          ? 'Primary Admin'
                          : 'Organization Admin',
                      ],
                      ['Organization', organizationName],
                    ].map(([label, value]) => (
                      <Grid
                        key={label}
                        size={{ xs: 12, sm: 6 }}
                      >
                        <Typography
                          sx={{
                            color: theme.muted,
                            fontSize: 11,
                            mb: 0.5,
                          }}
                        >
                          {label}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {value}
                        </Typography>
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              </AnimatedCard>

              {/* Demo Data Notice */}
              <Alert
                severity="info"
                sx={{
                  mb: 3,
                  bgcolor: 'rgba(255,226,89,0.06)',
                  color: theme.white,
                  border: `1px solid ${theme.border}`,
                  '& .MuiAlert-icon': {
                    color: theme.yellow,
                  },
                }}
              >
                The statistics and visitor activity below
                are demonstration data. Live data will
                appear after we implement the corresponding
                backend APIs.
              </Alert>

              {/* Statistics */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                {demoStats.map((stat, index) => (
                  <Grid
                    key={stat.title}
                    size={{
                      xs: 12,
                      sm: 6,
                      lg: 3,
                    }}
                  >
                    <AnimatedCard delay={index * 0.06}>
                      <Paper
                        sx={{
                          p: 2.5,
                          height: '100%',
                          bgcolor: theme.card,
                          border: `1px solid ${theme.border}`,
                          borderRadius: 3,
                          transition: '0.25s',
                          '&:hover': {
                            transform: 'translateY(-3px)',
                            borderColor: theme.yellow,
                          },
                        }}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            sx={{
                              color: theme.muted,
                              fontSize: 11,
                            }}
                          >
                            {stat.title}
                          </Typography>

                          <Box
                            sx={{
                              color: theme.yellow,
                              display: 'flex',
                            }}
                          >
                            {stat.icon}
                          </Box>
                        </Stack>

                        <Typography
                          sx={{
                            fontSize: 28,
                            fontWeight: 800,
                            my: 1,
                          }}
                        >
                          {stat.value}
                        </Typography>

                        <Typography
                          sx={{
                            color: theme.muted,
                            fontSize: 10,
                          }}
                        >
                          {stat.description}
                        </Typography>
                      </Paper>
                    </AnimatedCard>
                  </Grid>
                ))}
              </Grid>

              {/* Activity Panels */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, lg: 8 }}>
                  <AnimatedCard delay={0.2}>
                    <Paper
                      sx={{
                        p: 2.5,
                        height: '100%',
                        bgcolor: theme.card,
                        border: `1px solid ${theme.border}`,
                        borderRadius: 3,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 15,
                          fontWeight: 800,
                          mb: 0.5,
                        }}
                      >
                        Recent Visitors
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 10,
                          color: theme.muted,
                          mb: 2.5,
                        }}
                      >
                        Sample visitor activity
                      </Typography>

                      <Stack spacing={2}>
                        {demoVisitors.map((visitor) => (
                          <Box
                            key={visitor.id}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.5,
                              pb: 2,
                              borderBottom:
                                `1px solid ${theme.border}`,
                            }}
                          >
                            <Avatar
                              sx={{
                                width: 34,
                                height: 34,
                                bgcolor: theme.elevated,
                                color: theme.yellow,
                                fontSize: 12,
                              }}
                            >
                              {visitor.name.charAt(0)}
                            </Avatar>

                            <Box
                              sx={{
                                flexGrow: 1,
                                minWidth: 0,
                              }}
                            >
                              <Typography
                                sx={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                }}
                              >
                                {visitor.name}
                              </Typography>

                              <Typography
                                sx={{
                                  fontSize: 10,
                                  color: theme.muted,
                                }}
                              >
                                {visitor.purpose}
                                {' · '}
                                {visitor.time}
                              </Typography>
                            </Box>

                            <Chip
                              size="small"
                              label={visitor.status}
                              sx={{
                                fontSize: 10,
                                bgcolor:
                                  visitor.status === 'Pending'
                                    ? 'rgba(255,226,89,0.1)'
                                    : 'rgba(74,222,128,0.1)',
                                color:
                                  visitor.status === 'Pending'
                                    ? theme.yellow
                                    : '#4ADE80',
                              }}
                            />
                          </Box>
                        ))}
                      </Stack>
                    </Paper>
                  </AnimatedCard>
                </Grid>

                <Grid size={{ xs: 12, lg: 4 }}>
                  <AnimatedCard delay={0.25}>
                    <Paper
                      sx={{
                        p: 2.5,
                        height: '100%',
                        bgcolor: theme.card,
                        border: `1px solid ${theme.border}`,
                        borderRadius: 3,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 15,
                          fontWeight: 800,
                          mb: 0.5,
                        }}
                      >
                        Access Summary
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 10,
                          color: theme.muted,
                          mb: 3,
                        }}
                      >
                        Sample access metrics
                      </Typography>

                      <Stack spacing={3}>
                        {demoAccessSummary.map(
                          ({ label, value }) => (
                            <Box key={label}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                sx={{ mb: 1 }}
                              >
                                <Typography
                                  sx={{
                                    color: theme.muted,
                                    fontSize: 11,
                                  }}
                                >
                                  {label}
                                </Typography>

                                <Typography
                                  sx={{
                                    color: theme.yellow,
                                    fontWeight: 700,
                                    fontSize: 11,
                                  }}
                                >
                                  {value}%
                                </Typography>
                              </Stack>

                              <Box
                                sx={{
                                  height: 6,
                                  bgcolor: theme.elevated,
                                  borderRadius: 10,
                                  overflow: 'hidden',
                                }}
                              >
                                <Box
                                  sx={{
                                    width: `${value}%`,
                                    height: '100%',
                                    background: theme.gradient,
                                    borderRadius: 10,
                                  }}
                                />
                              </Box>
                            </Box>
                          )
                        )}

                        <Divider
                          sx={{
                            borderColor: theme.border,
                          }}
                        />

                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
                          <CheckCircleOutlinedIcon
                            sx={{
                              color: theme.yellow,
                              fontSize: 18,
                            }}
                          />

                          <Typography
                            sx={{
                              color: theme.muted,
                              fontSize: 11,
                            }}
                          >
                            Demo access metrics
                          </Typography>
                        </Stack>
                      </Stack>
                    </Paper>
                  </AnimatedCard>
                </Grid>
              </Grid>
            </>
          ) : (
            <AnimatedCard>
              <Paper
                sx={{
                  p: { xs: 3, md: 4 },
                  bgcolor: theme.card,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 3,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 19,
                    fontWeight: 800,
                    mb: 2,
                  }}
                >
                  {activeNav}
                </Typography>

                <Typography
                  sx={{
                    color: theme.muted,
                    fontSize: 12,
                  }}
                >
                  The {activeNav.toLowerCase()} module
                  will be implemented in the next
                  development phase.
                </Typography>
              </Paper>
            </AnimatedCard>
          )}
        </Container>
      </Box>
    </Box>
  );
}
