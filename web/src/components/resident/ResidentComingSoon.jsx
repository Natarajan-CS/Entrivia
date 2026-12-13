import {
  Box,
  Stack,
  Typography,
  Button,
  Chip,
  Divider,
} from '@mui/material';

import { motion, useReducedMotion } from 'motion/react';

import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';

import {
  C,
  gradientText,
} from '../../theme/entriviaTheme';

const moduleConfig = {
  'access-pass': {
    title: 'Digital Access Pass',
    icon: QrCode2RoundedIcon,
    description:
      'Your personal digital QR code for fast apartment gate verification.',
    features: [
      'Unique resident digital QR pass',
      'Pass validity and security guard verification',
      'Instant access status updates',
    ],
  },

  'visitor-pre-approval': {
    title: 'Visitor Pre-Approval',
    icon: HowToRegOutlinedIcon,
    description:
      'Pre-register guests, deliveries, and service visits for your flat.',
    features: [
      'Create pre-approved visitor passes',
      'Approve or decline walk-in visitor requests',
      'Share digital visitor QR passes',
    ],
  },

  'visitor-history': {
    title: 'Visitor History',
    icon: PeopleOutlinedIcon,
    description:
      'Review past, active, and scheduled visitors for your flat.',
    features: [
      'Filter visitors by status and date',
      'Inspect visitor check-in and check-out logs',
      'Track frequent guests and deliveries',
    ],
  },

  history: {
    title: 'Entry / Exit History',
    icon: HistoryRoundedIcon,
    description:
      'Track your apartment community entry and exit timestamps.',
    features: [
      'View verified entry and exit records',
      'Filter gate logs by date range',
      'Inspect gate verification details',
    ],
  },

  notifications: {
    title: 'Notifications',
    icon: NotificationsOutlinedIcon,
    description:
      'Stay updated on visitor arrivals, approvals, and gate alerts.',
    features: [
      'Real-time walk-in visitor arrival alerts',
      'Gate check-in and check-out notifications',
      'Apartment community announcements',
    ],
  },

  settings: {
    title: 'Settings',
    icon: SettingsOutlinedIcon,
    description:
      'Manage your resident portal preferences and security settings.',
    features: [
      'Update account password',
      'Notification preferences',
      'Resident portal preferences',
    ],
  },
};

const defaultConfig = {
  title: 'New Feature',
  icon: ConstructionRoundedIcon,
  description:
    'More features are being built for your resident workspace.',
  features: [],
};

export default function ResidentComingSoon({
  activePage,
  onPageChange,
}) {
  const reducedMotion = useReducedMotion();

  const config = moduleConfig[activePage] || defaultConfig;
  const Icon = config.icon;

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.08,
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
      key={activePage}
      variants={containerVariants}
      initial={reducedMotion ? false : 'hidden'}
      animate="visible"
      style={{ width: '100%' }}
    >
      <Stack spacing={3}>
        {/* Page Heading */}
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
            Resident Workspace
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
            }}
          >
            {config.title}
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
            {config.description}
          </Typography>
        </motion.div>

        {/* Coming Soon Card */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              position: 'relative',
              overflow: 'hidden',
              bgcolor: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: '14px',
              minHeight: 460,
              p: {
                xs: 2.5,
                sm: 4,
                md: 5,
              },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: 'absolute',
                width: 350,
                height: 350,
                right: -100,
                top: -140,
                opacity: 0.45,
                pointerEvents: 'none',
              }}
            >
              {Array.from({ length: 12 }, (_, index) => (
                <Box
                  key={index}
                  sx={{
                    position: 'absolute',
                    inset: index * 10,
                    borderRadius: '38%',
                    border: '1px solid rgba(255,170,55,0.15)',
                    transform: `rotate(${index * 8}deg)`,
                  }}
                />
              ))}
            </Box>

            <Stack
              alignItems="center"
              spacing={2}
              sx={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                maxWidth: 460,
                minWidth: 0,
                textAlign: 'center',
              }}
            >
              <Box
                sx={{
                  width: { xs: 76, md: 88 },
                  height: { xs: 76, md: 88 },
                  borderRadius: '20px',
                  display: 'grid',
                  placeItems: 'center',
                  background:
                    'linear-gradient(135deg, rgba(255,226,89,0.12), rgba(255,106,0,0.05))',
                  border: '1px solid rgba(255,226,89,0.16)',
                  boxShadow: '0 8px 30px rgba(255,170,55,0.05)',
                }}
              >
                <Icon
                  sx={{
                    fontSize: { xs: 36, md: 42 },
                    color: C.yellow,
                  }}
                />
              </Box>

              <Chip
                label="Coming Soon"
                size="small"
                sx={{
                  height: 25,
                  color: C.yellow,
                  fontSize: 10.5,
                  fontWeight: 650,
                  bgcolor: 'rgba(255,226,89,0.08)',
                  border: '1px solid rgba(255,226,89,0.12)',
                }}
              />

              <Typography
                sx={{
                  color: C.text,
                  fontSize: { xs: 21, md: 26 },
                  fontWeight: 750,
                  letterSpacing: '-0.035em',
                }}
              >
                {config.title} is on the way.
              </Typography>

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 12.5,
                  lineHeight: 1.9,
                  maxWidth: 360,
                }}
              >
                We&apos;re building this module to power smart apartment
                access and visitor workflows. It will be unlocked in an
                upcoming step.
              </Typography>

              {config.features.length > 0 && (
                <Box sx={{ width: '100%', textAlign: 'left' }}>
                  <Divider
                    sx={{
                      borderColor: C.border,
                      my: 1,
                    }}
                  />

                  <Typography
                    sx={{
                      color: C.muted,
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      mt: 2,
                      mb: 1.5,
                    }}
                  >
                    UPCOMING FEATURES
                  </Typography>

                  <Stack spacing={1}>
                    {config.features.map((feature) => (
                      <Stack
                        key={feature}
                        direction="row"
                        alignItems="center"
                        spacing={1.3}
                        sx={{
                          bgcolor: C.background,
                          border: `1px solid ${C.border}`,
                          borderRadius: '8px',
                          px: 1.5,
                          py: 1.4,
                        }}
                      >
                        <RadioButtonUncheckedRoundedIcon
                          sx={{
                            color: C.yellow,
                            fontSize: 15,
                            flexShrink: 0,
                          }}
                        />

                        <Typography
                          sx={{
                            color: C.text,
                            fontSize: 12,
                            fontWeight: 500,
                            lineHeight: 1.6,
                          }}
                        >
                          {feature}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              )}

              <Button
                onClick={() => onPageChange?.('overview')}
                startIcon={<ArrowBackRoundedIcon />}
                sx={{
                  mt: 1,
                  px: 2.5,
                  py: 1.1,
                  borderRadius: '9px',
                  color: C.yellow,
                  bgcolor: 'rgba(255,226,89,0.06)',
                  border: '1px solid rgba(255,226,89,0.15)',
                  fontSize: 12,
                  fontWeight: 650,
                  textTransform: 'none',
                  transition: 'all 0.2s ease',

                  '&:hover': {
                    bgcolor: 'rgba(255,226,89,0.12)',
                    borderColor: 'rgba(255,226,89,0.25)',
                  },

                  '&:focus-visible': {
                    outline: `2px solid ${C.yellow}`,
                    outlineOffset: '2px',
                  },
                }}
              >
                Back to Overview
              </Button>
            </Stack>
          </Box>
        </motion.div>
      </Stack>
    </motion.div>
  );
}
