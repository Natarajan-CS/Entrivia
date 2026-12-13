
import { useState } from 'react';

import {
  Box,
  Stack,
  Typography,
  Avatar,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';

import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';

import { C } from '../../theme/entriviaTheme';

const pageTitles = {
  overview: 'Overview',
  profile: 'My Profile',
  'access-pass': 'Access Pass',
  visitors: 'Visitors',
  history: 'Entry / Exit',
  notifications: 'Notifications',
  settings: 'Settings',
};

export default function EmployeeHeader({
  employee,
  activePage = 'overview',
  onMenuClick,
  onPageChange,
  onLogout,
}) {
  const [anchorEl, setAnchorEl] = useState(null);

  const menuOpen = Boolean(anchorEl);

  const pageTitle =
    pageTitles[activePage] || 'Overview';

  const employeeName =
    employee?.full_name || 'Employee';

  const organizationName =
    employee?.organization_name || 'Organization';

  const initials = employeeName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join('')
    .toUpperCase();

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfile = () => {
    handleMenuClose();
    onPageChange?.('profile');
  };

  const handleLogout = () => {
    handleMenuClose();
    onLogout?.();
  };

  const iconButtonSx = {
    width: 36,
    height: 36,
    color: C.muted,
    border: `1px solid ${C.border}`,
    borderRadius: '9px',
    transition: 'all 0.2s ease',

    '&:hover': {
      color: C.yellow,
      bgcolor: 'rgba(255,226,89,0.06)',
      borderColor: 'rgba(255,226,89,0.2)',
    },

    '&:focus-visible': {
      outline: `2px solid ${C.yellow}`,
      outlineOffset: '2px',
    },
  };

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        bgcolor: C.background,
        color: C.text,
        borderBottom: `1px solid ${C.border}`,
        px: { xs: 1.5, sm: 2.5, md: 3 },
        py: 1.5,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1.5}
        sx={{ minHeight: 42 }}
      >
        {/* Left Section */}

        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ minWidth: 0, flex: 1 }}
        >
          {/* Mobile Menu Button */}

          <IconButton
            onClick={onMenuClick}
            aria-label="Open employee navigation"
            sx={{
              ...iconButtonSx,
              display: {
                xs: 'inline-flex',
                md: 'none',
              },
              flexShrink: 0,
            }}
          >
            <MenuRoundedIcon
              sx={{ fontSize: 20 }}
            />
          </IconButton>

          {/* Page Title */}

          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 10.5,
                color: C.muted,
                mb: 0.4,
                display: {
                  xs: 'none',
                  sm: 'block',
                },
              }}
            >
              Employee Workspace / {pageTitle}
            </Typography>

            <Typography
              noWrap
              sx={{
                fontSize: { xs: 16, md: 19 },
                fontWeight: 750,
                letterSpacing: '-0.03em',
              }}
            >
              {pageTitle}
            </Typography>
          </Box>
        </Stack>

        {/* Right Section */}

        <Stack
          direction="row"
          alignItems="center"
          spacing={{ xs: 1, sm: 1.5, md: 2 }}
          sx={{ flexShrink: 0 }}
        >
          {/* Organization Name */}

          <Stack
            direction="row"
            alignItems="center"
            spacing={0.8}
            sx={{
              display: {
                xs: 'none',
                lg: 'flex',
              },
              maxWidth: 230,
              px: 1.4,
              py: 0.9,
              bgcolor: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: '9px',
            }}
          >
            <BusinessOutlinedIcon
              sx={{
                color: C.yellow,
                fontSize: 17,
                flexShrink: 0,
              }}
            />

            <Typography
              noWrap
              title={organizationName}
              sx={{
                color: C.muted,
                fontSize: 11.5,
                fontWeight: 550,
              }}
            >
              {organizationName}
            </Typography>
          </Stack>

          {/* Notification Button */}

          <Tooltip title="Notifications" arrow>
            <IconButton
              onClick={() =>
                onPageChange?.('notifications')
              }
              aria-label="Notifications"
              sx={iconButtonSx}
            >
              <NotificationsOutlinedIcon
                sx={{ fontSize: 19 }}
              />
            </IconButton>
          </Tooltip>

          <Divider
            orientation="vertical"
            flexItem
            sx={{
              borderColor: C.border,
              display: {
                xs: 'none',
                sm: 'block',
              },
              my: 0.5,
            }}
          />

          {/* Employee Profile Button */}

          <Box
            component="button"
            type="button"
            id="employee-profile-button"
            onClick={handleMenuOpen}
            aria-label="Open employee profile menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={
              menuOpen
                ? 'employee-profile-menu'
                : undefined
            }
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: 'transparent',
              border: '1px solid transparent',
              borderRadius: '10px',
              color: C.text,
              cursor: 'pointer',
              fontFamily: 'inherit',
              textAlign: 'left',
              p: 0.5,
              transition: 'all 0.2s ease',

              '&:hover': {
                bgcolor: C.surface,
                borderColor: C.border,
              },

              '&:focus-visible': {
                outline: `2px solid ${C.yellow}`,
              },
            }}
          >
            <Avatar
              sx={{
                width: 35,
                height: 35,
                bgcolor: 'rgba(255,226,89,0.12)',
                color: C.yellow,
                fontSize: 13,
                fontWeight: 750,
                border:
                  '1px solid rgba(255,226,89,0.16)',
              }}
            >
              {initials}
            </Avatar>

            <Box
              sx={{
                display: {
                  xs: 'none',
                  sm: 'block',
                },
                maxWidth: 130,
              }}
            >
              <Typography
                noWrap
                sx={{
                  fontSize: 12.5,
                  fontWeight: 650,
                  lineHeight: 1.4,
                }}
              >
                {employeeName}
              </Typography>

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 10.5,
                  mt: 0.2,
                }}
              >
                Employee
              </Typography>
            </Box>

            <KeyboardArrowDownRoundedIcon
              sx={{
                fontSize: 17,
                color: C.muted,
                transform: menuOpen
                  ? 'rotate(180deg)'
                  : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          </Box>
        </Stack>
      </Stack>

      {/* Employee Profile Dropdown */}

      <Menu
        id="employee-profile-menu"
        anchorEl={anchorEl}
        open={menuOpen}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          paper: {
            sx: {
              mt: 1.2,
              width: 245,
              maxWidth: 'calc(100vw - 24px)',
              bgcolor: C.surface,
              color: C.text,
              border: `1px solid ${C.border}`,
              borderRadius: '12px',
              boxShadow:
                '0 12px 40px rgba(0,0,0,0.35)',
              backgroundImage: 'none',
            },
          },
          list: {
            'aria-labelledby':
              'employee-profile-button',
            sx: {
              p: 0.8,
            },
          },
        }}
      >
        {/* Employee Information */}

        <Box sx={{ px: 1.5, py: 1.5 }}>
          <Typography
            sx={{
              fontSize: 13.5,
              fontWeight: 700,
              overflowWrap: 'anywhere',
            }}
          >
            {employeeName}
          </Typography>

          <Typography
            sx={{
              color: C.muted,
              fontSize: 11,
              mt: 0.5,
              overflowWrap: 'anywhere',
            }}
          >
            {employee?.email || 'Email unavailable'}
          </Typography>

          <Typography
            sx={{
              color: C.yellow,
              fontSize: 10.5,
              fontWeight: 600,
              mt: 1,
            }}
          >
            {employee?.employee_code || 'Employee'}
          </Typography>
        </Box>

        <Divider
          sx={{
            borderColor: C.border,
            my: 0.5,
          }}
        />

        {/* My Profile */}

        <MenuItem
          onClick={handleProfile}
          sx={{
            gap: 1.3,
            py: 1.2,
            borderRadius: '7px',
            color: C.muted,

            '&:hover': {
              color: C.yellow,
              bgcolor: 'rgba(255,226,89,0.07)',
            },
          }}
        >
          <PersonOutlineRoundedIcon
            sx={{ fontSize: 18 }}
          />

          <Typography sx={{ fontSize: 12.5 }}>
            My Profile
          </Typography>
        </MenuItem>

        <Divider
          sx={{
            borderColor: C.border,
            my: 0.5,
          }}
        />

        {/* Logout */}

        <MenuItem
          onClick={handleLogout}
          sx={{
            gap: 1.3,
            py: 1.2,
            borderRadius: '7px',
            color: '#F87171',

            '&:hover': {
              bgcolor: 'rgba(248,113,113,0.08)',
            },
          }}
        >
          <LogoutRoundedIcon
            sx={{ fontSize: 18 }}
          />

          <Typography sx={{ fontSize: 12.5 }}>
            Logout
          </Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
}
