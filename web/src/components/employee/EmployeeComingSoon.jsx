
import {
  Box,
  Stack,
  Typography,
  Button,
  Chip,
  Divider,
} from '@mui/material';

import { motion, useReducedMotion } from 'motion/react';

import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';

import {
  C,
  gradientText,
} from '../../theme/entriviaTheme';

// Module Configuration

const moduleConfig = {
  'access-pass': {
    title: 'Access Pass',
    icon: QrCode2RoundedIcon,
    description:
      'Secure digital access to your organization.',
    features: [
      'Personal digital QR pass',
      'Secure entry and exit verification',
      'Access pass validity',
    ],
  },

  visitors: {
    title: 'Visitors',
    icon: PeopleOutlinedIcon,
    description:
      'Manage and track your visitor requests.',
    features: [
      'Create visitor requests',
      'Track visitor approval status',
      'Generate approved visitor passes',
    ],
  },

  history: {
    title: 'Entry / Exit',
    icon: HistoryRoundedIcon,
    description:
      'Track your organization access history.',
    features: [
      'View entry and exit records',
      'Filter records by date',
      'View access history details',
    ],
  },

  notifications: {
    title: 'Notifications',
    icon: NotificationsOutlinedIcon,
    description:
      'Stay informed about your workspace.',
    features: [
      'Visitor approval updates',
      'Access-related notifications',
      'Organization announcements',
    ],
  },

  settings: {
    title: 'Settings',
    icon: SettingsOutlinedIcon,
    description:
      'Manage your account preferences.',
    features: [
      'Change account password',
      'Notification preferences',
      'Account preferences',
    ],
  },
};

// Default Configuration

const defaultConfig = {
  title: 'New Feature',
  icon: ConstructionRoundedIcon,
  description:
    'More features are being developed for your workspace.',
  features: [],
};

// Main Component

export default function EmployeeComingSoon({
  activePage,
  onPageChange,
}) {
  const reducedMotion = useReducedMotion();

  const config =
    moduleConfig[activePage] || defaultConfig;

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
            Employee Workspace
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

            <Box
              component="span"
              sx={gradientText}
            >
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

            {/* Decorative Background */}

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
              {Array.from(
                { length: 12 },
                (_, index) => (
                  <Box
                    key={index}
                    sx={{
                      position: 'absolute',
                      inset: index * 10,
                      borderRadius: '38%',
                      border:
                        '1px solid rgba(255,170,55,0.15)',
                      transform:
                        `rotate(${index * 8}deg)`,
                    }}
                  />
                )
              )}
            </Box>

            {/* Main Content */}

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

              {/* Module Icon */}

              <Box
                sx={{
                  width: { xs: 76, md: 88 },
                  height: { xs: 76, md: 88 },
                  borderRadius: '20px',
                  display: 'grid',
                  placeItems: 'center',
                  background:
                    'linear-gradient(135deg, rgba(255,226,89,0.12), rgba(255,106,0,0.05))',
                  border:
                    '1px solid rgba(255,226,89,0.16)',
                  boxShadow:
                    '0 8px 30px rgba(255,170,55,0.05)',
                }}
              >
                <Icon
                  sx={{
                    fontSize: {
                      xs: 36,
                      md: 42,
                    },
                    color: C.yellow,
                  }}
                />
              </Box>

              {/* Status */}

              <Chip
                label="Coming Soon"
                size="small"
                sx={{
                  height: 25,
                  color: C.yellow,
                  fontSize: 10.5,
                  fontWeight: 650,
                  bgcolor: 'rgba(255,226,89,0.08)',
                  border:
                    '1px solid rgba(255,226,89,0.12)',
                }}
              />

              {/* Title */}

              <Typography
                sx={{
                  color: C.text,
                  fontSize: {
                    xs: 21,
                    md: 26,
                  },
                  fontWeight: 750,
                  letterSpacing: '-0.035em',
                }}
              >
                {config.title} is on the way.
              </Typography>

              {/* Description */}

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 12.5,
                  lineHeight: 1.9,
                  maxWidth: 360,
                }}
              >
                We're building this feature to
                improve your Entrivia experience.
                It will be available in a future
                update.
              </Typography>

              {/* Upcoming Features */}

              {config.features.length > 0 && (
                <Box
                  sx={{
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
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
                          border:
                            `1px solid ${C.border}`,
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

              {/* Back to Overview */}

              <Button
                onClick={() =>
                  onPageChange?.('overview')
                }
                startIcon={
                  <ArrowBackRoundedIcon />
                }
                sx={{
                  mt: 1,
                  px: 2.5,
                  py: 1.1,
                  borderRadius: '9px',
                  color: C.yellow,
                  bgcolor: 'rgba(255,226,89,0.06)',
                  border:
                    '1px solid rgba(255,226,89,0.15)',
                  fontSize: 12,
                  fontWeight: 650,
                  textTransform: 'none',
                  transition: 'all 0.2s ease',

                  '&:hover': {
                    bgcolor:
                      'rgba(255,226,89,0.12)',
                    borderColor:
                      'rgba(255,226,89,0.25)',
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
