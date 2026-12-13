import {
  Box,
  Stack,
  Typography,
  IconButton,
  Divider,
  Tooltip,
} from '@mui/material';

import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuOpenRoundedIcon from '@mui/icons-material/MenuOpenRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';

import {
  C,
  gradientText,
} from '../../theme/entriviaTheme';

const CURRENT_YEAR = new Date().getFullYear();

const navigationItems = [
  {
    id: 'overview',
    label: 'Overview',
    icon: DashboardOutlinedIcon,
  },
  {
    id: 'profile',
    label: 'My Profile',
    icon: PersonOutlineRoundedIcon,
  },
  {
    id: 'access-pass',
    label: 'Digital Access Pass',
    icon: QrCode2RoundedIcon,
  },
  {
    id: 'visitor-pre-approval',
    label: 'Visitor Pre-Approval',
    icon: HowToRegOutlinedIcon,
  },
  {
    id: 'visitor-history',
    label: 'Visitor History',
    icon: PeopleOutlinedIcon,
  },
  {
    id: 'history',
    label: 'Entry / Exit History',
    icon: HistoryRoundedIcon,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: NotificationsOutlinedIcon,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: SettingsOutlinedIcon,
  },
];

export default function ResidentSidebar({
  activePage = 'overview',
  onPageChange,
  collapsed = false,
  onToggle,
  onLogout,
}) {
  return (
    <Box
      component="aside"
      sx={{
        width: collapsed ? 72 : 236,
        minWidth: collapsed ? 72 : 236,
        height: '100dvh',
        boxSizing: 'border-box',
        position: 'sticky',
        top: 0,
        bgcolor: C.surface,
        color: C.text,
        borderRight: `1px solid ${C.border}`,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'width 0.25s ease, min-width 0.25s ease',

        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
        },
      }}
    >
      {/* Brand */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent={
          collapsed ? 'center' : 'space-between'
        }
        sx={{
          minHeight: 64,
          px: collapsed ? 1 : 2,
          flexShrink: 0,
          flexWrap: 'nowrap',
        }}
      >
        {!collapsed && (
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ minWidth: 0 }}
          >
            <Typography
              sx={{
                ...gradientText,
                fontSize: 27,
                fontWeight: 850,
                lineHeight: 1,
              }}
            >
              E
            </Typography>

            <Typography
              noWrap
              sx={{
                fontSize: 19,
                fontWeight: 750,
                letterSpacing: '-0.04em',
              }}
            >
              Entrivia
            </Typography>
          </Stack>
        )}

        <Tooltip
          title={
            collapsed
              ? 'Expand sidebar'
              : 'Collapse sidebar'
          }
        >
          <IconButton
            onClick={onToggle}
            aria-label={
              collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
            aria-expanded={!collapsed}
            size="small"
            sx={{
              color: C.muted,
              flexShrink: 0,
            }}
          >
            {collapsed ? (
              <MenuRoundedIcon fontSize="small" />
            ) : (
              <MenuOpenRoundedIcon fontSize="small" />
            )}
          </IconButton>
        </Tooltip>
      </Stack>

      <Divider sx={{ borderColor: C.border }} />

      {/* Scrollable Navigation */}
      <Box
        component="nav"
        aria-label="Resident navigation"
        data-lenis-prevent=""
        data-lenis-prevent-wheel=""
        sx={{
          flex: '1 1 0',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          overscrollBehavior: 'contain',
          touchAction: 'pan-y',
          scrollBehavior: 'auto',

          scrollbarWidth: 'thin',
          scrollbarColor: '#38383E transparent',

          px: collapsed ? 1.2 : 1.5,
          py: 2,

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
        {!collapsed && (
          <Typography
            sx={{
              color: C.muted,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.12em',
              px: 1.5,
              mb: 1.5,
            }}
          >
            RESIDENT PORTAL
          </Typography>
        )}

        <Stack spacing={0.6}>
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            return (
              <Tooltip
                key={item.id}
                title={collapsed ? item.label : ''}
                placement="right"
                arrow
              >
                <Box
                  component="button"
                  type="button"
                  aria-label={item.label}
                  aria-current={
                    isActive ? 'page' : undefined
                  }
                  onClick={() => onPageChange(item.id)}
                  sx={{
                    width: '100%',
                    minHeight: 40,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: collapsed
                      ? 'center'
                      : 'flex-start',
                    gap: 1.4,
                    px: collapsed ? 0 : 1.5,
                    borderRadius: '9px',
                    border: '1px solid',
                    borderColor: isActive
                      ? 'rgba(255,226,89,0.12)'
                      : 'transparent',
                    bgcolor: isActive
                      ? 'rgba(255,226,89,0.08)'
                      : 'transparent',
                    color: isActive ? C.yellow : C.muted,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    transition: 'all 0.2s ease',

                    '&:hover': {
                      bgcolor: 'rgba(255,226,89,0.06)',
                      color: C.yellow,
                    },

                    '&:focus-visible': {
                      outline: `2px solid ${C.yellow}`,
                      outlineOffset: '-2px',
                    },
                  }}
                >
                  <Icon
                    sx={{
                      fontSize: 19,
                      flexShrink: 0,
                    }}
                  />

                  {!collapsed && (
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 12.5,
                        fontWeight: isActive ? 650 : 500,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.label}
                    </Typography>
                  )}
                </Box>
              </Tooltip>
            );
          })}
        </Stack>
      </Box>

      {/* Logout Section */}
      <Box
        sx={{
          px: collapsed ? 1.2 : 1.5,
          pb: 1.5,
          flexShrink: 0,
        }}
      >
        <Divider
          sx={{
            borderColor: C.border,
            mb: 1.5,
          }}
        />

        <Tooltip
          title={collapsed ? 'Logout' : ''}
          placement="right"
          arrow
        >
          <Box
            component="button"
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            sx={{
              width: '100%',
              minHeight: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed
                ? 'center'
                : 'flex-start',
              gap: 1.4,
              px: collapsed ? 0 : 1.5,
              border: 'none',
              borderRadius: '9px',
              bgcolor: 'transparent',
              color: '#F87171',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.2s ease',

              '&:hover': {
                bgcolor: 'rgba(248,113,113,0.08)',
              },

              '&:focus-visible': {
                outline: '2px solid #F87171',
                outlineOffset: '-2px',
              },
            }}
          >
            <LogoutRoundedIcon sx={{ fontSize: 19 }} />

            {!collapsed && (
              <Typography
                component="span"
                sx={{
                  fontSize: 12.5,
                  fontWeight: 550,
                }}
              >
                Logout
              </Typography>
            )}
          </Box>
        </Tooltip>

        {!collapsed && (
          <Typography
            sx={{
              color: C.muted,
              fontSize: 10,
              textAlign: 'center',
              mt: 1.5,
            }}
          >
            Entrivia © {CURRENT_YEAR}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
