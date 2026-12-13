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

import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';

import { C } from '../../theme/entriviaTheme';

const pageTitles = {
  overview: 'Overview',
  profile: 'My Profile',
  'access-pass': 'Digital Access Pass',
  'visitor-pre-approval': 'Visitor Pre-Approval',
  'visitor-history': 'Visitor History',
  history: 'Entry / Exit History',
  notifications: 'Notifications',
  settings: 'Settings',
};

export default function ResidentHeader({
  resident,
  activePage = 'overview',
  onMenuClick,
  onPageChange,
  onLogout,
}) {
  const [anchorEl, setAnchorEl] = useState(null);

  const menuOpen = Boolean(anchorEl);
  const pageTitle = pageTitles[activePage] || 'Overview';

  const residentName = resident?.full_name || 'Resident';
  const organizationName =
    resident?.organization_name || 'Apartment Community';

  const flatLabel = resident?.flat_number
    ? `Flat ${resident.flat_number}${resident.block ? ` · Block ${resident.block}` : ''}`
    : 'Resident';

  const initials =
    residentName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0))
      .join('')
      .toUpperCase() || 'R';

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
          <IconButton
            onClick={onMenuClick}
            aria-label="Open resident navigation"
            sx={{
              ...iconButtonSx,
              display: {
                xs: 'inline-flex',
                md: 'none',
              },
              flexShrink: 0,
            }}
          >
            <MenuRoundedIcon sx={{ fontSize: 20 }} />
          </IconButton>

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
              Resident Workspace / {pageTitle}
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
          {/* Apartment Community Badge */}
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.8}
            sx={{
              display: {
                xs: 'none',
                lg: 'flex',
              },
              maxWidth: 240,
              px: 1.4,
              py: 0.9,
              bgcolor: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: '9px',
            }}
          >
            <ApartmentOutlinedIcon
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
              onClick={() => onPageChange?.('notifications')}
              aria-label="Notifications"
              sx={iconButtonSx}
            >
              <NotificationsOutlinedIcon sx={{ fontSize: 19 }} />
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

          {/* Resident Profile Button */}
          <Box
            component="button"
            type="button"
            id="resident-profile-button"
            onClick={handleMenuOpen}
            aria-label="Open resident profile menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={
              menuOpen ? 'resident-profile-menu' : undefined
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
                border: '1px solid rgba(255,226,89,0.16)',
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
                maxWidth: 145,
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
                {residentName}
              </Typography>

              <Typography
                noWrap
                sx={{
                  color: C.muted,
                  fontSize: 10.5,
                  mt: 0.2,
                }}
              >
                {resident?.is_primary ? 'Primary Resident' : 'Resident'}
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

      {/* Resident Profile Dropdown */}
      <Menu
        id="resident-profile-menu"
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
              width: 255,
              maxWidth: 'calc(100vw - 24px)',
              bgcolor: C.surface,
              color: C.text,
              border: `1px solid ${C.border}`,
              borderRadius: '12px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
              backgroundImage: 'none',
            },
          },
          list: {
            'aria-labelledby': 'resident-profile-button',
            sx: {
              p: 0.8,
            },
          },
        }}
      >
        <Box sx={{ px: 1.5, py: 1.5 }}>
          <Typography
            sx={{
              fontSize: 13.5,
              fontWeight: 700,
              overflowWrap: 'anywhere',
            }}
          >
            {residentName}
          </Typography>

          <Typography
            sx={{
              color: C.muted,
              fontSize: 11,
              mt: 0.5,
              overflowWrap: 'anywhere',
            }}
          >
            {resident?.email || 'Email unavailable'}
          </Typography>

          <Typography
            sx={{
              color: C.yellow,
              fontSize: 10.5,
              fontWeight: 600,
              mt: 1,
            }}
          >
            {resident?.resident_code || 'Resident'} · {flatLabel}
          </Typography>
        </Box>

        <Divider
          sx={{
            borderColor: C.border,
            my: 0.5,
          }}
        />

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
          <PersonOutlineRoundedIcon sx={{ fontSize: 18 }} />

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
          <LogoutRoundedIcon sx={{ fontSize: 18 }} />

          <Typography sx={{ fontSize: 12.5 }}>
            Logout
          </Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
}
