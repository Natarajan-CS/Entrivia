
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, useReducedMotion } from 'motion/react';

import {
  Alert, Avatar, Box, Button, Chip, CircularProgress,
  Container, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, Drawer, Grid, IconButton,
  List, ListItemButton, ListItemIcon, ListItemText,
  MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';

import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';

import { API_URL } from '../services/api';
const TOKEN_KEY = 'entrivia_super_admin_token';

const C = {
  bg: '#0D0D0F',
  sidebar: '#141416',
  card: '#1A1A1E',
  elevated: '#252529',
  yellow: '#FFE259',
  orange: '#FF6A00',
  white: '#FFFFFF',
  muted: '#B5B5BC',
  border: 'rgba(255,226,89,0.14)',
  gradient: 'linear-gradient(110deg, #FFE259, #FF9A32, #FF6A00)',
};

const sidebarWidth = 250;

const navigation = [
  { label: 'Overview', icon: <DashboardOutlinedIcon /> },
  { label: 'Organizations', icon: <BusinessOutlinedIcon /> },
  { label: 'Pending Approvals', icon: <PendingActionsOutlinedIcon /> },
  { label: 'Platform Users', icon: <GroupsOutlinedIcon /> },
  { label: 'Reports', icon: <AssessmentOutlinedIcon /> },
  { label: 'Settings', icon: <SettingsOutlinedIcon /> },
];

const panelSx = {
  bgcolor: C.card,
  border: `1px solid ${C.border}`,
  borderRadius: 3,
};

const statusColors = {
  active: '#4ADE80',
  pending: C.yellow,
  suspended: '#FB7185',
  rejected: '#F87171',
};

function AnimatedCard({ children }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.3 }}
    >
      {children}
    </motion.div>
  );
}

function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Cannot connect to FastAPI. Check the backend server.';
    }

    const detail = error.response.data?.detail;

    if (typeof detail === 'string') return detail;

    if (Array.isArray(detail)) {
      return detail.map((item) => {
        const location = Array.isArray(item.loc)
          ? item.loc.join('.')
          : 'Request';

        return `${location}: ${item.msg || 'Invalid value'}`;
      }).join('; ');
    }

    return `Request failed (${error.response.status}).`;
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.';
}

function normalizeOrganizations(data) {
  if (!Array.isArray(data)) {
    throw new Error('Unexpected organizations response format.');
  }

  return data.map((org) => ({
    organization_id: org.organization_id ?? org.id,
    organization_name: org.organization_name ?? org.name,
    organization_email: org.organization_email ?? org.email,
    organization_type: org.organization_type,
    status: org.status,
    created_at: org.created_at,
    primary_admin_name: org.primary_admin_name ?? null,
    primary_admin_email: org.primary_admin_email ?? null,
  }));
}

function StatusChip({ status }) {
  const color = statusColors[status] || C.muted;

  return (
    <Chip
      size="small"
      label={status ? status.toUpperCase() : 'UNKNOWN'}
      sx={{
        bgcolor: `${color}18`,
        color,
        fontWeight: 700,
        fontSize: 10,
      }}
    />
  );
}

function StatCard({ label, value, icon, color = C.yellow }) {
  return (
    <Paper sx={{ ...panelSx, p: 2.5, height: '100%' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography sx={{ color: C.muted, fontSize: 12 }}>
          {label}
        </Typography>
        <Box sx={{ color }}>{icon}</Box>
      </Stack>

      <Typography sx={{ fontSize: 29, fontWeight: 800, mt: 1 }}>
        {value}
      </Typography>
    </Paper>
  );
}

export default function SuperAdminDashboard() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('Overview');

  const [admin, setAdmin] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [pendingOrganizations, setPendingOrganizations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [action, setAction] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setAdmin(null);
    navigate('/super-admin/login', { replace: true });
  }, [navigate]);

  const getHeaders = useCallback(() => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) {
      throw new Error('Super Admin session is missing.');
    }

    return { Authorization: `Bearer ${token}` };
  }, []);

  const fetchOrganizations = useCallback(async () => {
    const headers = getHeaders();

    const [allResponse, pendingResponse] = await Promise.all([
      axios.get(`${API_URL}/super-admin/organizations`, { headers }),
      axios.get(`${API_URL}/super-admin/organizations/pending`, { headers }),
    ]);

    const all = normalizeOrganizations(allResponse.data);
    const pending = normalizeOrganizations(pendingResponse.data);

    setOrganizations(all);
    setPendingOrganizations(pending);

    return { all, pending };
  }, [getHeaders]);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        navigate('/super-admin/login', { replace: true });
        return;
      }

      try {
        const headers = { Authorization: `Bearer ${token}` };

        const profileResponse = await axios.get(
          `${API_URL}/auth/super-admin/me`,
          { headers }
        );

        if (profileResponse.data.role !== 'super_admin') {
          throw new Error('Super Admin access required.');
        }

        const [allResponse, pendingResponse] = await Promise.all([
          axios.get(`${API_URL}/super-admin/organizations`, { headers }),
          axios.get(`${API_URL}/super-admin/organizations/pending`, { headers }),
        ]);

        if (!cancelled) {
          setAdmin(profileResponse.data);
          setOrganizations(normalizeOrganizations(allResponse.data));
          setPendingOrganizations(
            normalizeOrganizations(pendingResponse.data)
          );
        }
      } catch (err) {
        if (cancelled) return;

        if (
          axios.isAxiosError(err) &&
          [401, 403].includes(err.response?.status)
        ) {
          logout();
          return;
        }

        setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [navigate, logout]);

  const counts = useMemo(() => ({
    total: organizations.length,
    active: organizations.filter((org) => org.status === 'active').length,
    pending: pendingOrganizations.length,
    suspended: organizations.filter(
      (org) => org.status === 'suspended'
    ).length,
    rejected: organizations.filter(
      (org) => org.status === 'rejected'
    ).length,
  }), [organizations, pendingOrganizations]);

  const filteredOrganizations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return organizations.filter((org) => {
      const matchesStatus =
        statusFilter === 'all' || org.status === statusFilter;

      const matchesSearch = [
        org.organization_name,
        org.organization_email,
        org.primary_admin_name,
        org.primary_admin_email,
      ].some((value) => (value || '').toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [organizations, statusFilter, search]);

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    setError('');
    setSuccess('');

    try {
      await fetchOrganizations();
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        [401, 403].includes(err.response?.status)
      ) {
        logout();
        return;
      }

      setError(getErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  };

  const openAction = (org, nextAction) => {
    if (!org.organization_id) {
      setError('Organization ID is missing.');
      return;
    }

    setSelectedOrg(org);
    setAction(nextAction);
    setRemarks('');
    setError('');
    setSuccess('');
  };

  const closeAction = () => {
    if (submitting) return;

    setSelectedOrg(null);
    setAction('');
    setRemarks('');
  };

  const handleAction = async () => {
    if (!selectedOrg || submitting) return;

    const allowedActions = ['approve', 'reject', 'suspend', 'reactivate'];

    if (!allowedActions.includes(action)) {
      setError('Invalid organization action.');
      return;
    }

    if (action === 'reject' && !remarks.trim()) {
      setError('Please provide a rejection reason.');
      return;
    }

    const validStatuses = {
      approve: 'pending',
      reject: 'pending',
      suspend: 'active',
      reactivate: 'suspended',
    };

    if (selectedOrg.status !== validStatuses[action]) {
      setError('Organization status does not allow this action.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    let saved = false;

    try {
      const endpoint =
        `${API_URL}/super-admin/organizations/` +
        `${selectedOrg.organization_id}/${action}`;

      const payload =
        action === 'approve' || action === 'reject'
          ? { remarks: remarks.trim() || null }
          : undefined;

      await axios.post(endpoint, payload, {
        headers: getHeaders(),
      });

      saved = true;

      const messages = {
        approve: 'approved',
        reject: 'rejected',
        suspend: 'suspended',
        reactivate: 'reactivated',
      };

      const message =
        `${selectedOrg.organization_name} ` +
        `${messages[action]} successfully.`;

      closeActionAfterSave();
      setSuccess(message);

      await fetchOrganizations();
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        [401, 403].includes(err.response?.status)
      ) {
        logout();
        return;
      }

      setError(
        saved
          ? `Action saved, but list refresh failed: ${getErrorMessage(err)}`
          : getErrorMessage(err)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const closeActionAfterSave = () => {
    setSelectedOrg(null);
    setAction('');
    setRemarks('');
  };

  const renderOrganizationCard = (org, pendingMode = false) => (
    <Paper
      key={org.organization_id}
      sx={{
        bgcolor: C.elevated,
        border: `1px solid ${C.border}`,
        borderRadius: 2.5,
        p: 2,
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: 'flex-start', md: 'center' }}
      >
        <Avatar sx={{
          bgcolor: 'rgba(255,226,89,0.12)',
          color: C.yellow,
        }}>
          {org.organization_type === 'apartment'
            ? <ApartmentOutlinedIcon />
            : <BusinessOutlinedIcon />}
        </Avatar>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
            {org.organization_name}
          </Typography>

          <Typography sx={{
            fontSize: 11,
            color: C.muted,
            mt: 0.5,
            overflowWrap: 'anywhere',
          }}>
            {org.organization_type === 'apartment' ? 'Apartment' : 'Office'}
            {' · '}
            {org.organization_email}
          </Typography>

          <Typography sx={{
            fontSize: 11,
            color: C.muted,
            mt: 0.5,
          }}>
            Primary Admin: {org.primary_admin_name || 'Not assigned'}
          </Typography>

          {org.primary_admin_email && (
            <Typography sx={{
              fontSize: 11,
              color: C.muted,
              overflowWrap: 'anywhere',
            }}>
              {org.primary_admin_email}
            </Typography>
          )}

          {org.created_at && (
            <Typography sx={{
              fontSize: 10,
              color: C.muted,
              mt: 0.5,
            }}>
              Registered: {new Date(org.created_at).toLocaleDateString()}
            </Typography>
          )}
        </Box>

        <StatusChip status={org.status} />

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {pendingMode && (
            <>
              <Button
                size="small"
                onClick={() => openAction(org, 'approve')}
                sx={{
                  background: C.gradient,
                  color: '#111',
                  fontWeight: 700,
                  textTransform: 'none',
                }}
              >
                Approve
              </Button>

              <Button
                size="small"
                color="error"
                variant="outlined"
                onClick={() => openAction(org, 'reject')}
                sx={{ textTransform: 'none' }}
              >
                Reject
              </Button>
            </>
          )}

          {!pendingMode && org.status === 'active' && (
            <Button
              size="small"
              color="error"
              variant="outlined"
              startIcon={<BlockOutlinedIcon />}
              onClick={() => openAction(org, 'suspend')}
              sx={{ textTransform: 'none' }}
            >
              Suspend
            </Button>
          )}

          {!pendingMode && org.status === 'suspended' && (
            <Button
              size="small"
              startIcon={<CheckCircleOutlinedIcon />}
              onClick={() => openAction(org, 'reactivate')}
              sx={{
                background: C.gradient,
                color: '#111',
                fontWeight: 700,
                textTransform: 'none',
              }}
            >
              Reactivate
            </Button>
          )}

          {!pendingMode && org.status === 'pending' && (
            <Button
              size="small"
              onClick={() => setActiveNav('Pending Approvals')}
              sx={{ color: C.yellow, textTransform: 'none' }}
            >
              Review
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );

  const renderPending = () => (
    pendingOrganizations.length === 0 ? (
      <Box sx={{ py: 5, textAlign: 'center' }}>
        <CheckCircleOutlinedIcon
          sx={{ fontSize: 35, color: '#4ADE80', mb: 1 }}
        />
        <Typography sx={{ fontWeight: 700 }}>
          No pending organization requests
        </Typography>
        <Typography sx={{ color: C.muted, fontSize: 12, mt: 0.5 }}>
          All currently pending registrations have been reviewed.
        </Typography>
      </Box>
    ) : (
      <Stack spacing={1.5}>
        {pendingOrganizations.map((org) =>
          renderOrganizationCard(org, true)
        )}
      </Stack>
    )
  );

  const refreshButton = (
    <Button
      startIcon={refreshing
        ? <CircularProgress size={15} sx={{ color: C.yellow }} />
        : <RefreshOutlinedIcon />}
      disabled={refreshing}
      onClick={handleRefresh}
      sx={{ color: C.yellow, textTransform: 'none' }}
    >
      Refresh
    </Button>
  );

  if (loading) {
    return (
      <Box sx={{
        minHeight: '100vh',
        bgcolor: C.bg,
        color: C.white,
        display: 'grid',
        placeItems: 'center',
      }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress sx={{ color: C.yellow }} />
          <Typography sx={{ fontSize: 12 }}>
            Verifying Super Admin session...
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (!admin) {
    return (
      <Box sx={{
        minHeight: '100vh',
        bgcolor: C.bg,
        display: 'grid',
        placeItems: 'center',
        p: 3,
      }}>
        <Stack spacing={2} sx={{ maxWidth: 450, width: '100%' }}>
          <Alert severity="error">
            {error || 'Unable to verify Super Admin session.'}
          </Alert>

          <Button
            onClick={() => window.location.reload()}
            sx={{ color: C.yellow }}
          >
            Retry
          </Button>

          <Button onClick={logout} sx={{ color: C.muted }}>
            Return to Super Admin Login
          </Button>
        </Stack>
      </Box>
    );
  }

  const sidebar = (
    <Box sx={{
      height: '100%',
      bgcolor: C.sidebar,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <Box sx={{ px: 3, py: 3 }}>
        <Typography
          component={RouterLink}
          to="/"
          sx={{
            color: C.white,
            textDecoration: 'none',
            fontSize: 23,
            fontWeight: 800,
          }}
        >
          Entrivia
          <Box component="span" sx={{ color: C.yellow }}>.</Box>
        </Typography>

        <Typography sx={{ color: C.muted, fontSize: 11, mt: 0.5 }}>
          Super Admin Portal
        </Typography>
      </Box>

      <Divider sx={{ borderColor: C.border }} />

      <List
        data-lenis-prevent=""
        data-lenis-prevent-wheel=""
        sx={{
          px: 1.5,
          py: 2,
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
              color: C.muted,
              borderRadius: 2,
              mb: 0.6,
              '& .MuiListItemIcon-root': {
                minWidth: 38,
                color: 'inherit',
              },
              '&.Mui-selected': {
                bgcolor: 'rgba(255,226,89,0.1)',
                color: C.yellow,
              },
              '&.Mui-selected:hover': {
                bgcolor: 'rgba(255,226,89,0.15)',
              },
            }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{
                primary: {
                  sx: { fontSize: 12.5, fontWeight: 600 },
                },
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Divider sx={{ borderColor: C.border }} />

      <Box sx={{ p: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <Avatar sx={{
            bgcolor: 'rgba(255,226,89,0.12)',
            color: C.yellow,
          }}>
            <AdminPanelSettingsOutlinedIcon />
          </Avatar>

          <Box>
            <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
              {admin.full_name || 'Super Admin'}
            </Typography>
            <Typography sx={{ color: C.muted, fontSize: 10 }}>
              Platform Administrator
            </Typography>
          </Box>
        </Stack>

        <Button
          fullWidth
          startIcon={<LogoutOutlinedIcon />}
          onClick={logout}
          sx={{
            color: C.muted,
            justifyContent: 'flex-start',
            textTransform: 'none',
          }}
        >
          Logout
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{
      display: 'flex',
      minHeight: '100vh',
      bgcolor: C.bg,
      color: C.white,
    }}>
      {/* Desktop Sidebar */}
      <Box sx={{
        width: sidebarWidth,
        flexShrink: 0,
        display: { xs: 'none', md: 'block' },
        borderRight: `1px solid ${C.border}`,
      }}>
        <Box sx={{ position: 'sticky', top: 0, height: '100dvh' }}>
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
              bgcolor: C.sidebar,
              overflow: 'hidden',
            },
          },
        }}
      >
        {sidebar}
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box sx={{
          px: { xs: 2, md: 3 },
          py: 2,
          bgcolor: C.sidebar,
          borderBottom: `1px solid ${C.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
        }}>
          <IconButton
            onClick={() => setMobileOpen(true)}
            sx={{ display: { md: 'none' }, color: C.yellow }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
              Super Admin Dashboard
            </Typography>
            <Typography sx={{ color: C.muted, fontSize: 11 }}>
              Entrivia Platform Control
            </Typography>
          </Box>

          <Chip
            size="small"
            label="Super Admin"
            sx={{
              bgcolor: 'rgba(255,226,89,0.1)',
              color: C.yellow,
            }}
          />

          <Avatar sx={{
            bgcolor: 'rgba(255,226,89,0.12)',
            color: C.yellow,
          }}>
            <AdminPanelSettingsOutlinedIcon />
          </Avatar>
        </Box>

        <Container maxWidth="xl" sx={{ py: 3 }}>
          {error && (
            <Alert
              severity="error"
              onClose={() => setError('')}
              sx={{ mb: 2 }}
            >
              {error}
            </Alert>
          )}

          {success && (
            <Alert
              severity="success"
              onClose={() => setSuccess('')}
              sx={{ mb: 2 }}
            >
              {success}
            </Alert>
          )}

          {activeNav === 'Overview' && (
            <>
              <AnimatedCard>
                <Paper sx={{
                  p: 3,
                  mb: 3,
                  borderRadius: 3,
                  border: `1px solid ${C.border}`,
                  background: 'linear-gradient(120deg, #1A1A1E, #302315)',
                }}>
                  <Typography sx={{
                    color: C.yellow,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 1.2,
                    mb: 1,
                  }}>
                    PLATFORM OVERVIEW
                  </Typography>

                  <Typography sx={{
                    fontSize: 24,
                    fontWeight: 800,
                    mb: 1,
                  }}>
                    Welcome, {admin.full_name || 'Super Admin'}
                  </Typography>

                  <Typography sx={{ color: C.muted, fontSize: 12 }}>
                    Manage organizations, review registrations, and
                    monitor the Entrivia platform.
                  </Typography>
                </Paper>
              </AnimatedCard>

              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <StatCard
                    label="Total Organizations"
                    value={counts.total}
                    icon={<BusinessOutlinedIcon />}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <StatCard
                    label="Active Organizations"
                    value={counts.active}
                    color="#4ADE80"
                    icon={<CheckCircleOutlinedIcon />}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <StatCard
                    label="Pending Approvals"
                    value={counts.pending}
                    icon={<PendingActionsOutlinedIcon />}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <StatCard
                    label="Suspended Organizations"
                    value={counts.suspended}
                    color="#FB7185"
                    icon={<BlockOutlinedIcon />}
                  />
                </Grid>
              </Grid>

              <Paper sx={{ ...panelSx, p: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography sx={{ fontSize: 15, fontWeight: 800 }}>
                    Pending Registrations
                  </Typography>
                  {refreshButton}
                </Stack>

                {renderPending()}
              </Paper>
            </>
          )}

          {activeNav === 'Organizations' && (
            <AnimatedCard>
              <Paper sx={{ ...panelSx, p: 2.5 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  sx={{ mb: 2 }}
                >
                  <Box>
                    <Typography sx={{ fontSize: 17, fontWeight: 800 }}>
                      Organization Management
                    </Typography>

                    <Typography sx={{ color: C.muted, fontSize: 11, mt: 0.5 }}>
                      View, suspend, and reactivate registered organizations.
                    </Typography>
                  </Box>

                  {refreshButton}
                </Stack>

                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={2}
                  sx={{ mb: 3 }}
                >
                  <TextField
                    size="small"
                    fullWidth
                    label="Search organizations"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    sx={{
                      '& .MuiInputBase-root': { color: C.white },
                      '& .MuiInputLabel-root': { color: C.muted },
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: C.border,
                      },
                    }}
                  />

                  <TextField
                    select
                    size="small"
                    label="Status"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    sx={{
                      minWidth: 180,
                      '& .MuiInputBase-root': { color: C.white },
                      '& .MuiInputLabel-root': { color: C.muted },
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: C.border,
                      },
                    }}
                    slotProps={{
                      select: {
                        MenuProps: {
                          PaperProps: {
                            sx: {
                              bgcolor: C.elevated,
                              color: C.white,
                            },
                          },
                        },
                      },
                    }}
                  >
                    <MenuItem value="all">All</MenuItem>
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="suspended">Suspended</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                  </TextField>
                </Stack>

                <Typography sx={{
                  color: C.muted,
                  fontSize: 11,
                  mb: 2,
                }}>
                  Showing {filteredOrganizations.length} of {counts.total} organizations
                </Typography>

                {filteredOrganizations.length === 0 ? (
                  <Typography sx={{
                    color: C.muted,
                    textAlign: 'center',
                    py: 5,
                    fontSize: 12,
                  }}>
                    No organizations match your filters.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {filteredOrganizations.map((org) =>
                      renderOrganizationCard(org)
                    )}
                  </Stack>
                )}
              </Paper>
            </AnimatedCard>
          )}

          {activeNav === 'Pending Approvals' && (
            <AnimatedCard>
              <Paper sx={{ ...panelSx, p: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography sx={{ fontSize: 17, fontWeight: 800 }}>
                    Pending Approvals ({counts.pending})
                  </Typography>
                  {refreshButton}
                </Stack>

                {renderPending()}
              </Paper>
            </AnimatedCard>
          )}

          {!['Overview', 'Organizations', 'Pending Approvals'].includes(
            activeNav
          ) && (
            <AnimatedCard>
              <Paper sx={{ ...panelSx, p: 3 }}>
                <Typography sx={{
                  fontSize: 18,
                  fontWeight: 800,
                  mb: 1,
                }}>
                  {activeNav}
                </Typography>

                <Typography sx={{ color: C.muted, fontSize: 12 }}>
                  This module will be implemented when its
                  backend endpoints are ready.
                </Typography>
              </Paper>
            </AnimatedCard>
          )}
        </Container>
      </Box>

      {/* Confirmation Dialog */}
      <Dialog
        open={Boolean(selectedOrg)}
        onClose={closeAction}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: {
              bgcolor: C.card,
              color: C.white,
              border: `1px solid ${C.border}`,
              borderRadius: 3,
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {{
            approve: 'Approve Organization',
            reject: 'Reject Organization',
            suspend: 'Suspend Organization',
            reactivate: 'Reactivate Organization',
          }[action] || 'Confirm Action'}
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 13, color: C.muted, mb: 2 }}>
            {selectedOrg?.organization_name}
          </Typography>

          {action === 'suspend' && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Suspending this organization will block its admins
              from accessing protected organization features.
            </Alert>
          )}

          {action === 'reactivate' && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Reactivating this organization restores its active status.
            </Alert>
          )}

          {(action === 'approve' || action === 'reject') && (
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              helperText={
                action === 'reject'
                  ? 'A rejection reason is required.'
                  : 'Optional approval note.'
              }
              slotProps={{ htmlInput: { maxLength: 500 } }}
              sx={{
                mt: 1,
                '& .MuiInputBase-root': { color: C.white },
                '& .MuiInputLabel-root': { color: C.muted },
                '& .MuiFormHelperText-root': { color: C.muted },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: C.border,
                },
              }}
            />
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={closeAction}
            disabled={submitting}
            sx={{ color: C.muted, textTransform: 'none' }}
          >
            Cancel
          </Button>

          <Button
            onClick={handleAction}
            disabled={
              submitting ||
              (action === 'reject' && !remarks.trim())
            }
            sx={{
              background:
                ['reject', 'suspend'].includes(action)
                  ? '#FB7185'
                  : C.gradient,
              color: '#111',
              fontWeight: 700,
              textTransform: 'none',
            }}
          >
            {submitting
              ? 'Processing...'
              : `Confirm ${
                  action.charAt(0).toUpperCase() + action.slice(1)
                }`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
