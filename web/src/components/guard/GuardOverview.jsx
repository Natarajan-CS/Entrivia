import {
  Box,
  Stack,
  Typography,
  Button,
  Chip,
} from '@mui/material';

import { motion, useReducedMotion } from 'motion/react';

import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import {
  C,
  gradientText,
} from '../../theme/entriviaTheme';

const cardSx = {
  bgcolor: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: '12px',
  p: { xs: 2, md: 2.5 },
  height: '100%',
  boxSizing: 'border-box',
};

const iconBoxSx = {
  width: 38,
  height: 38,
  borderRadius: '9px',
  bgcolor: 'rgba(255,226,89,0.09)',
  color: C.yellow,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
};

function SummaryCard({
  icon: Icon,
  label,
  value,
  status = false,
  isActive = false,
}) {
  return (
    <Box
      sx={{
        ...cardSx,
        transition: 'all 0.25s ease',

        '&:hover': {
          borderColor: 'rgba(255,226,89,0.22)',
          transform: 'translateY(-3px)',
        },

        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
          '&:hover': {
            transform: 'none',
          },
        },
      }}
    >
      <Box sx={{ ...iconBoxSx, mb: 2 }}>
        <Icon sx={{ fontSize: 20 }} />
      </Box>

      <Typography
        sx={{
          color: C.muted,
          fontSize: 11.5,
          mb: 0.8,
        }}
      >
        {label}
      </Typography>

      {status ? (
        <Chip
          label={isActive ? 'Active' : 'Inactive'}
          size="small"
          sx={{
            height: 24,
            fontSize: 11,
            fontWeight: 650,
            bgcolor: isActive
              ? 'rgba(34,197,94,0.10)'
              : 'rgba(239,68,68,0.10)',
            color: isActive ? '#22C55E' : '#F87171',
          }}
        />
      ) : (
        <Typography
          sx={{
            color: C.text,
            fontSize: 15,
            fontWeight: 650,
            lineHeight: 1.5,
            overflowWrap: 'anywhere',
          }}
        >
          {value || 'Not assigned'}
        </Typography>
      )}
    </Box>
  );
}

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 1.3,
        p: 1.4,
        bgcolor: 'transparent',
        border: `1px solid ${C.border}`,
        borderRadius: '9px',
        color: C.text,
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'all 0.2s ease',

        '&:hover': {
          bgcolor: 'rgba(255,226,89,0.04)',
          borderColor: 'rgba(255,226,89,0.22)',
        },

        '&:focus-visible': {
          outline: `2px solid ${C.yellow}`,
          outlineOffset: '2px',
        },
      }}
    >
      <Box
        sx={{
          ...iconBoxSx,
          width: 34,
          height: 34,
        }}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 650 }}>
          {title}
        </Typography>

        <Typography
          sx={{
            fontSize: 10.5,
            color: C.muted,
            mt: 0.4,
          }}
        >
          {description}
        </Typography>
      </Box>

      <ChevronRightRoundedIcon
        sx={{
          color: C.muted,
          fontSize: 19,
          flexShrink: 0,
        }}
      />
    </Box>
  );
}

export default function GuardOverview({ guard, onPageChange }) {
  const reducedMotion = useReducedMotion();

  const guardName = guard?.full_name || 'Security Guard';
  const firstName =
    guardName.trim().split(/\s+/)[0] || 'Guard';
  const organizationName = guard?.organization_name || 'Organization';
  const isActive = guard?.is_active === true;

  const orgTypeLabel =
    guard?.organization_type === 'apartment'
      ? 'Apartment Community'
      : 'Office Campus';

  const summaryCards = [
    {
      icon: BadgeOutlinedIcon,
      label: 'Guard Code',
      value: guard?.guard_code,
    },
    {
      icon: SecurityOutlinedIcon,
      label: 'Assigned Gate',
      value: guard?.assigned_gate,
    },
    {
      icon: AccessTimeOutlinedIcon,
      label: 'Duty Shift',
      value: guard?.shift,
    },
    {
      icon: ShieldOutlinedIcon,
      label: 'Account Status',
      status: true,
      isActive,
    },
  ];

  const quickActions = [
    {
      icon: PersonOutlineRoundedIcon,
      title: 'My Profile',
      description: 'View your guard credentials and gate assignment',
      page: 'profile',
    },
    {
      icon: QrCodeScannerOutlinedIcon,
      title: 'QR Verification',
      description: 'Scan and verify member & visitor QR passes (coming soon)',
      page: 'qr-scanner',
    },
    {
      icon: HowToRegOutlinedIcon,
      title: 'Walk-In Visitor',
      description: 'Register walk-in visitors at the gate (coming soon)',
      page: 'walk-in',
    },
    {
      icon: HistoryRoundedIcon,
      title: 'Entry / Exit Logs',
      description: 'Record and monitor gate check-ins (coming soon)',
      page: 'entry-exit',
    },
  ];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.07,
      },
    },
  };

  const itemVariants = {
    hidden: {
      opacity: reducedMotion ? 1 : 0,
      y: reducedMotion ? 0 : 12,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reducedMotion ? 0 : 0.35,
        ease: 'easeOut',
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial={reducedMotion ? false : 'hidden'}
      animate="visible"
      style={{ width: '100%' }}
    >
      <Stack spacing={3}>
        {/* Welcome Section */}
        <motion.div variants={itemVariants}>
          <Typography
            sx={{
              color: C.yellow,
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: '0.13em',
              textTransform: 'uppercase',
              mb: 1,
            }}
          >
            Security Desk
          </Typography>

          <Typography
            component="h1"
            sx={{
              color: C.text,
              fontSize: {
                xs: 24,
                sm: 28,
                md: 32,
              },
              fontWeight: 750,
              letterSpacing: '-0.045em',
              overflowWrap: 'anywhere',
            }}
          >
            Welcome back, {firstName}
            <Box component="span" sx={gradientText}>
              .
            </Box>
          </Typography>

          <Typography
            sx={{
              color: C.muted,
              fontSize: 12.5,
              lineHeight: 1.7,
              mt: 0.8,
            }}
          >
            Monitor gate operations, verify digital access passes, and
            manage visitor check-ins.
          </Typography>
        </motion.div>

        {/* Duty Banner */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '14px',
              border: '1px solid rgba(255,226,89,0.14)',
              background:
                'linear-gradient(110deg, #211D17 0%, #1A1A1E 65%, #211A15 100%)',
              p: { xs: 2.5, md: 3.5 },
              minHeight: 165,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: 'absolute',
                right: -65,
                top: -90,
                width: 320,
                height: 320,
                opacity: 0.65,
                pointerEvents: 'none',
                display: {
                  xs: 'none',
                  sm: 'block',
                },
              }}
            >
              {Array.from({ length: 12 }, (_, index) => (
                <Box
                  key={index}
                  sx={{
                    position: 'absolute',
                    inset: index * 10,
                    borderRadius: '38%',
                    border: '1px solid rgba(255,170,55,0.20)',
                    transform: `rotate(${index * 8}deg)`,
                  }}
                />
              ))}
            </Box>

            <Box
              sx={{
                position: 'relative',
                zIndex: 1,
                maxWidth: 560,
                minWidth: 0,
              }}
            >
              <Typography
                sx={{
                  color: C.yellow,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  mb: 1.2,
                }}
              >
                ASSIGNED ORGANIZATION · {orgTypeLabel.toUpperCase()}
              </Typography>

              <Typography
                sx={{
                  color: C.text,
                  fontSize: { xs: 21, md: 26 },
                  fontWeight: 750,
                  letterSpacing: '-0.035em',
                  overflowWrap: 'anywhere',
                }}
              >
                {organizationName}
              </Typography>

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 12,
                  lineHeight: 1.8,
                  mt: 1,
                  mb: 2,
                }}
              >
                Securely verify authorized entries, log walk-in visitors,
                and maintain real-time gate accountability.
              </Typography>

              <Stack
                direction="row"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
              >
                <Chip
                  label={isActive ? 'On Duty · Active' : 'Inactive account'}
                  size="small"
                  icon={
                    <ShieldOutlinedIcon
                      sx={{
                        fontSize: '15px !important',
                        color: 'inherit !important',
                      }}
                    />
                  }
                  sx={{
                    height: 26,
                    fontSize: 10.5,
                    fontWeight: 650,
                    bgcolor: isActive
                      ? 'rgba(34,197,94,0.10)'
                      : 'rgba(239,68,68,0.10)',
                    color: isActive ? '#22C55E' : '#F87171',
                    border: isActive
                      ? '1px solid rgba(34,197,94,0.15)'
                      : '1px solid rgba(239,68,68,0.15)',
                  }}
                />

                {guard?.assigned_gate && (
                  <Chip
                    label={guard.assigned_gate}
                    size="small"
                    icon={
                      <SecurityOutlinedIcon
                        sx={{
                          fontSize: '15px !important',
                          color: 'inherit !important',
                        }}
                      />
                    }
                    sx={{
                      height: 26,
                      fontSize: 10.5,
                      fontWeight: 650,
                      bgcolor: 'rgba(255,226,89,0.09)',
                      color: C.yellow,
                      border: `1px solid ${C.border}`,
                    }}
                  />
                )}
              </Stack>
            </Box>
          </Box>
        </motion.div>

        {/* Summary Cards */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                xl: 'repeat(4, minmax(0, 1fr))',
              },
              gap: 2,
            }}
          >
            {summaryCards.map((item) => (
              <SummaryCard key={item.label} {...item} />
            ))}
          </Box>
        </motion.div>

        {/* Gate QR Scanner and Quick Actions */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                lg: 'repeat(2, minmax(0, 1fr))',
              },
              gap: 2,
            }}
          >
            <Box sx={cardSx}>
              <Typography sx={{ fontSize: 15, fontWeight: 700, mb: 0.6 }}>
                Gate QR Scanner
              </Typography>

              <Typography sx={{ fontSize: 11.5, color: C.muted, mb: 2 }}>
                Verify employee, resident, and visitor QR passes.
              </Typography>

              <Box
                sx={{
                  minHeight: 165,
                  borderRadius: '10px',
                  border: `1px dashed ${C.border}`,
                  bgcolor: C.background,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1.2,
                  p: 2,
                }}
              >
                <QrCodeScannerOutlinedIcon
                  sx={{
                    fontSize: 58,
                    color: C.muted,
                    opacity: 0.5,
                  }}
                />

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: 12,
                    fontWeight: 550,
                  }}
                >
                  QR verification coming in Step 5.18
                </Typography>
              </Box>

              <Button
                fullWidth
                onClick={() => onPageChange?.('qr-scanner')}
                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                sx={{
                  mt: 2,
                  py: 1,
                  fontSize: 12,
                  fontWeight: 600,
                  color: C.yellow,
                  border: '1px solid rgba(255,226,89,0.15)',
                  borderRadius: '8px',
                  textTransform: 'none',

                  '&:hover': {
                    bgcolor: 'rgba(255,226,89,0.07)',
                  },
                }}
              >
                Open QR Verification
              </Button>
            </Box>

            <Box sx={cardSx}>
              <Typography sx={{ fontSize: 15, fontWeight: 700, mb: 0.6 }}>
                Quick Actions
              </Typography>

              <Typography sx={{ fontSize: 11.5, color: C.muted, mb: 2 }}>
                Navigate your security guard workspace.
              </Typography>

              <Stack spacing={1.2}>
                {quickActions.map((action) => (
                  <QuickAction
                    key={action.page}
                    icon={action.icon}
                    title={action.title}
                    description={action.description}
                    onClick={() => onPageChange?.(action.page)}
                  />
                ))}
              </Stack>
            </Box>
          </Box>
        </motion.div>

        {/* Live Gate Activity */}
        <motion.div variants={itemVariants}>
          <Box sx={cardSx}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
            >
              <Box>
                <Typography sx={{ fontSize: 15, fontWeight: 700, mb: 0.6 }}>
                  Recent Entry / Exit Logs
                </Typography>

                <Typography sx={{ fontSize: 11.5, color: C.muted }}>
                  Real-time gate verification and visitor check-in activity.
                </Typography>
              </Box>

              <Button
                onClick={() => onPageChange?.('entry-exit')}
                endIcon={<ArrowForwardRoundedIcon />}
                sx={{
                  color: C.yellow,
                  fontSize: 11,
                  textTransform: 'none',
                  flexShrink: 0,
                }}
              >
                View All
              </Button>
            </Stack>

            <Box
              sx={{
                minHeight: 145,
                mt: 2,
                borderRadius: '10px',
                border: `1px dashed ${C.border}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                textAlign: 'center',
                p: 2,
              }}
            >
              <HistoryRoundedIcon
                sx={{
                  fontSize: 36,
                  color: C.muted,
                  opacity: 0.6,
                }}
              />

              <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>
                Gate logging coming soon
              </Typography>

              <Typography
                sx={{
                  fontSize: 11,
                  color: C.muted,
                  lineHeight: 1.7,
                }}
              >
                Entry and exit logs verified at your gate will appear here
                once access tracking is active.
              </Typography>
            </Box>
          </Box>
        </motion.div>
      </Stack>
    </motion.div>
  );
}
