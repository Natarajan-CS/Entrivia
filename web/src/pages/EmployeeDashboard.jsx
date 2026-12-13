
import {
    useEffect,
    useState,
    useRef,
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
    Box,
    Stack,
    Typography,
    Button,
    CircularProgress,
    Alert,
    Drawer,
    useMediaQuery,
    useTheme,
} from '@mui/material';

import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

import EmployeeSidebar from '../components/employee/EmployeeSidebar';
import EmployeeHeader from '../components/employee/EmployeeHeader';
import EmployeeOverview from '../components/employee/EmployeeOverview';
import EmployeeProfile from '../components/employee/EmployeeProfile';
import EmployeeComingSoon from '../components/employee/EmployeeComingSoon';
import DigitalAccessPass from '../components/common/DigitalAccessPass';
import HostVisitorCenter from '../components/common/HostVisitorCenter';
import MemberEntryExitHistory from '../components/common/MemberEntryExitHistory';
import NotificationsCenter from '../components/common/NotificationsCenter';

import {
    C,
    gradientText,
} from '../theme/entriviaTheme';

import api from '../services/api';

const TOKEN_KEY = 'entrivia_employee_token';

const VALID_PAGES = [
    'overview',
    'profile',
    'access-pass',
    'visitors',
    'history',
    'notifications',
    'settings',
];

export default function EmployeeDashboard() {
    const navigate = useNavigate();

    const theme = useTheme();

    const isMobile = useMediaQuery(
        theme.breakpoints.down('md')
    );

    const mainContentRef = useRef(null);

    // Employee Authentication State

    const [employee, setEmployee] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [retryCount, setRetryCount] = useState(0);

    // Dashboard Navigation State

    const [activePage, setActivePage] =
        useState('overview');

    const [collapsed, setCollapsed] =
        useState(false);

    const [mobileOpen, setMobileOpen] =
        useState(false);

    // Fetch Authenticated Employee Profile

    useEffect(() => {
        const token =
            sessionStorage.getItem(TOKEN_KEY);

        if (!token) {
            navigate('/login', {
                replace: true,
            });

            return;
        }

        const controller = new AbortController();

        const loadEmployeeProfile = async () => {
            setLoading(true);
            setError('');

            try {
                const response = await api.get(
                    '/auth/employee/me',
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        signal: controller.signal,
                    }
                );

                if (!controller.signal.aborted) {
                    setEmployee(response.data);
                }
            } catch (err) {
                if (controller.signal.aborted) {
                    return;
                }

                const status = err.response?.status;

                // Invalid Token or Unauthorized Account

                if (status === 401 || status === 403) {
                    sessionStorage.removeItem(TOKEN_KEY);

                    navigate('/login', {
                        replace: true,
                    });

                    return;
                }

                // Server or Network Error

                setError(
                    'Unable to load your employee profile. Please try again.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadEmployeeProfile();

        return () => {
            controller.abort();
        };
    }, [navigate, retryCount]);

    // Close Mobile Drawer on Desktop Resize

    useEffect(() => {
        if (!isMobile) {
            setMobileOpen(false);
        }
    }, [isMobile]);

    // Scroll to Top on Page Change

    useEffect(() => {
        mainContentRef.current?.scrollTo({
            top: 0,
            behavior: 'instant',
        });
    }, [activePage]);

    // Handle Dashboard Navigation

    const handlePageChange = (page) => {
        if (!VALID_PAGES.includes(page)) {
            return;
        }

        setActivePage(page);
        setMobileOpen(false);
    };

    // Toggle Desktop Sidebar

    const handleSidebarToggle = () => {
        setCollapsed((previous) => !previous);
    };

    // Open Mobile Sidebar

    const handleMobileOpen = () => {
        setMobileOpen(true);
    };

    // Close Mobile Sidebar

    const handleMobileClose = () => {
        setMobileOpen(false);
    };

    // Employee Logout

    const handleLogout = () => {
        sessionStorage.removeItem(TOKEN_KEY);

        setEmployee(null);
        setMobileOpen(false);

        navigate('/login', {
            replace: true,
        });
    };

    // Retry Profile Request

    const handleRetry = () => {
        setRetryCount((previous) => previous + 1);
    };

    // Dynamic Page Rendering

    const renderActivePage = () => {
        switch (activePage) {
            case 'overview':
                return (
                    <EmployeeOverview
                        employee={employee}
                        onPageChange={handlePageChange}
                    />
                );

            case 'profile':
                return (
                    <EmployeeProfile
                        employee={employee}
                    />
                );

            case 'access-pass':
                return (
                    <DigitalAccessPass
                        tokenKey={TOKEN_KEY}
                        workspaceLabel="Employee Workspace"
                    />
                );

            case 'visitors':
                return (
                    <HostVisitorCenter
                        tokenKey={TOKEN_KEY}
                        workspaceLabel="Employee Workspace"
                        title="Visitor Management"
                        description="Pre-register office guests, approve walk-in requests, and share visitor QR passes."
                    />
                );

            case 'history':
                return (
                    <MemberEntryExitHistory
                        tokenKey={TOKEN_KEY}
                        workspaceLabel="Employee Workspace"
                    />
                );

            case 'notifications':
                return (
                    <NotificationsCenter
                        tokenKey={TOKEN_KEY}
                        workspaceLabel="Employee Workspace"
                    />
                );

            case 'settings':
                return (
                    <EmployeeComingSoon
                        activePage={activePage}
                        onPageChange={handlePageChange}
                    />
                );

            default:
                return (
                    <EmployeeOverview
                        employee={employee}
                        onPageChange={handlePageChange}
                    />
                );
        }
    };

    // Loading Screen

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
                <Stack
                    spacing={2.5}
                    alignItems="center"
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                    >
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
                        sx={{
                            color: C.yellow,
                        }}
                    />

                    <Typography
                        sx={{
                            color: C.muted,
                            fontSize: 12,
                        }}
                    >
                        Loading your workspace...
                    </Typography>
                </Stack>
            </Box>
        );
    }

    // Error Screen

    if (error || !employee) {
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
                        Unable to load workspace
                    </Typography>

                    <Typography
                        sx={{
                            fontSize: 12,
                            color: C.muted,
                            lineHeight: 1.8,
                            mb: 2.5,
                        }}
                    >
                        We couldn't retrieve your employee
                        information.
                    </Typography>

                    <Alert
                        severity="error"
                        sx={{
                            mb: 2.5,
                            fontSize: 12,
                            borderRadius: '8px',
                        }}
                    >
                        {error ||
                            'Employee information is unavailable.'}
                    </Alert>

                    <Stack spacing={1.2}>
                        <Button
                            fullWidth
                            onClick={handleRetry}
                            startIcon={
                                <RefreshRoundedIcon />
                            }
                            sx={{
                                py: 1.1,
                                color: '#0D0D0F',
                                background:
                                    'linear-gradient(110deg, #FFE259, #FF9A32, #FF6A00)',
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
                            startIcon={
                                <ArrowBackRoundedIcon />
                            }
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

    // Main Employee Dashboard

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

            {/* Desktop Sidebar */}

            <Box
                sx={{
                    display: {
                        xs: 'none',
                        md: 'block',
                    },
                    flexShrink: 0,
                }}
            >
                <EmployeeSidebar
                    activePage={activePage}
                    onPageChange={handlePageChange}
                    collapsed={collapsed}
                    onToggle={handleSidebarToggle}
                    onLogout={handleLogout}
                />
            </Box>

            {/* Mobile Sidebar Drawer */}

            <Drawer
                variant="temporary"
                anchor="left"
                open={isMobile && mobileOpen}
                onClose={handleMobileClose}
                slotProps={{
                    paper: {
                        sx: {
                            width: 228,
                            maxWidth: '85vw',
                            bgcolor: C.surface,
                            color: C.text,
                            borderRight:
                                `1px solid ${C.border}`,
                            backgroundImage: 'none',
                            overflowX: 'hidden',
                        },
                    },
                }}
                sx={{
                    display: {
                        xs: 'block',
                        md: 'none',
                    },
                }}
            >
                <EmployeeSidebar
                    activePage={activePage}
                    onPageChange={handlePageChange}
                    collapsed={false}
                    onToggle={handleMobileClose}
                    onLogout={handleLogout}
                />
            </Drawer>

            {/* Main Workspace */}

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

                {/* Dashboard Header */}

                <EmployeeHeader
                    employee={employee}
                    activePage={activePage}
                    onMenuClick={handleMobileOpen}
                    onPageChange={handlePageChange}
                    onLogout={handleLogout}
                />

                {/* Scrollable Dashboard Content */}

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
                            px: {
                                xs: 1.5,
                                sm: 2.5,
                                md: 3,
                                xl: 4,
                            },
                            py: {
                                xs: 2.5,
                                md: 3,
                            },
                        }}
                    >
                        {renderActivePage()}
                    </Box>

                    {/* Dashboard Footer */}

                    <Box
                        sx={{
                            px: 3,
                            py: 2.5,
                            textAlign: 'center',
                        }}
                    >
                        <Typography
                            sx={{
                                fontSize: 10.5,
                                color: C.muted,
                            }}
                        >
                            © {new Date().getFullYear()} Entrivia.
                            Employee Workspace.
                        </Typography>
                    </Box>
                </Box>
            </Box>
        </Box>
    );
}
