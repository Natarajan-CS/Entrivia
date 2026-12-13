import {
  Box,
  Stack,
  Typography,
  Avatar,
  Chip,
  Divider,
} from '@mui/material';

import { motion, useReducedMotion } from 'motion/react';

import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import StarOutlinedIcon from '@mui/icons-material/StarOutlined';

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
  width: 36,
  height: 36,
  borderRadius: '9px',
  bgcolor: 'rgba(255,226,89,0.09)',
  color: C.yellow,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
};

function formatLabel(value) {
  if (!value) return 'Not provided';

  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ProfileField({ icon: Icon, label, value }) {
  return (
    <Stack direction="row" spacing={1.4} alignItems="flex-start">
      {Icon && (
        <Box
          sx={{
            ...iconBoxSx,
            width: 32,
            height: 32,
            bgcolor: 'rgba(255,255,255,0.035)',
            color: C.muted,
          }}
        >
          <Icon sx={{ fontSize: 17 }} />
        </Box>
      )}

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{
            color: C.muted,
            fontSize: 11,
            mb: 0.6,
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            color: C.text,
            fontSize: 13,
            fontWeight: 550,
            lineHeight: 1.6,
            overflowWrap: 'anywhere',
          }}
        >
          {value === 0 ? '0' : value || 'Not provided'}
        </Typography>
      </Box>
    </Stack>
  );
}

function ProfileSection({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <Box sx={cardSx}>
      <Stack direction="row" alignItems="center" spacing={1.3}>
        <Box sx={iconBoxSx}>
          <Icon sx={{ fontSize: 20 }} />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 700,
              color: C.text,
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: C.muted,
              fontSize: 10.5,
              mt: 0.4,
              lineHeight: 1.5,
            }}
          >
            {description}
          </Typography>
        </Box>
      </Stack>

      <Divider
        sx={{
          borderColor: C.border,
          my: 2.2,
        }}
      />

      <Stack spacing={2.5}>{children}</Stack>
    </Box>
  );
}

export default function ResidentProfile({ resident }) {
  const reducedMotion = useReducedMotion();

  const residentName = resident?.full_name || 'Resident';
  const organizationName =
    resident?.organization_name || 'Apartment Community';
  const isActive = resident?.is_active === true;

  const initials =
    residentName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0))
      .join('')
      .toUpperCase() || 'R';

  const flatDisplay = resident?.flat_number
    ? `Flat ${resident.flat_number}${resident.block ? ` · Block ${resident.block}` : ''}`
    : 'Not assigned';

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
            Resident Account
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
            My Profile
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
            View your registered resident identity, flat assignment, and
            community information.
          </Typography>
        </motion.div>

        {/* Resident Identity Card */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              bgcolor: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: '14px',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                height: { xs: 95, md: 125 },
                position: 'relative',
                overflow: 'hidden',
                background:
                  'linear-gradient(110deg, #332B1B 0%, #211D17 45%, #1A1A1E 100%)',
                p: { xs: 2, md: 3 },
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  width: 330,
                  height: 330,
                  right: -70,
                  top: -110,
                  pointerEvents: 'none',
                  opacity: 0.75,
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

              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Typography
                  sx={{
                    color: C.yellow,
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '0.16em',
                  }}
                >
                  ENTRIVIA
                </Typography>

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: 12,
                    mt: 0.8,
                  }}
                >
                  Resident Identity
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                px: { xs: 2, md: 3 },
                pb: { xs: 2, md: 3 },
              }}
            >
              <Stack
                direction={{
                  xs: 'column',
                  sm: 'row',
                }}
                alignItems={{
                  xs: 'flex-start',
                  sm: 'flex-end',
                }}
                spacing={2}
                sx={{ mt: -4 }}
              >
                <Avatar
                  sx={{
                    width: { xs: 72, md: 84 },
                    height: { xs: 72, md: 84 },
                    bgcolor: '#393020',
                    color: C.yellow,
                    fontSize: { xs: 26, md: 30 },
                    fontWeight: 750,
                    border: `4px solid ${C.surface}`,
                    boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
                  }}
                >
                  {initials}
                </Avatar>

                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    pb: 0.5,
                  }}
                >
                  <Typography
                    sx={{
                      color: C.text,
                      fontSize: { xs: 21, md: 24 },
                      fontWeight: 750,
                      letterSpacing: '-0.03em',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {residentName}
                  </Typography>

                  <Typography
                    sx={{
                      color: C.muted,
                      fontSize: 12,
                      mt: 0.4,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {resident?.is_primary
                      ? 'Primary Resident'
                      : 'Additional Resident'}
                  </Typography>

                  <Typography
                    sx={{
                      color: C.yellow,
                      fontSize: 11,
                      fontWeight: 650,
                      mt: 0.7,
                    }}
                  >
                    {resident?.resident_code || 'Not provided'}
                  </Typography>
                </Box>

                <Chip
                  label={isActive ? 'Active Account' : 'Inactive Account'}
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
                    height: 27,
                    fontSize: 10.5,
                    fontWeight: 650,
                    bgcolor: isActive
                      ? 'rgba(34,197,94,0.10)'
                      : 'rgba(239,68,68,0.10)',
                    color: isActive ? '#22C55E' : '#F87171',
                  }}
                />
              </Stack>

              <Divider
                sx={{
                  borderColor: C.border,
                  my: 2.5,
                }}
              />

              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={2}
                flexWrap="wrap"
                useFlexGap
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{ minWidth: 0 }}
                >
                  <ApartmentOutlinedIcon
                    sx={{
                      color: C.yellow,
                      fontSize: 19,
                    }}
                  />

                  <Typography
                    sx={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {organizationName}
                  </Typography>
                </Stack>

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: 11,
                  }}
                >
                  {flatDisplay}
                </Typography>
              </Stack>
            </Box>
          </Box>
        </motion.div>

        {/* Profile Information Sections */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'repeat(2, minmax(0, 1fr))',
            },
            gap: 2,
          }}
        >
          {/* Personal Information */}
          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={PersonOutlineRoundedIcon}
              title="Personal Information"
              description="Your registered contact details"
            >
              <ProfileField
                icon={PersonOutlineRoundedIcon}
                label="Full Name"
                value={resident?.full_name}
              />

              <ProfileField
                icon={EmailOutlinedIcon}
                label="Email Address"
                value={resident?.email}
              />

              <ProfileField
                icon={PhoneOutlinedIcon}
                label="Phone Number"
                value={resident?.phone}
              />
            </ProfileSection>
          </motion.div>

          {/* Residence Details */}
          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={MeetingRoomOutlinedIcon}
              title="Residence Details"
              description="Your assigned flat and resident role"
            >
              <ProfileField
                icon={BadgeOutlinedIcon}
                label="Resident Code"
                value={resident?.resident_code}
              />

              <ProfileField
                icon={MeetingRoomOutlinedIcon}
                label="Flat & Block"
                value={flatDisplay}
              />

              <ProfileField
                icon={ApartmentRoundedIcon}
                label="Floor"
                value={resident?.floor}
              />

              <ProfileField
                icon={StarOutlinedIcon}
                label="Primary Responsibility"
                value={
                  resident?.is_primary
                    ? 'Primary Resident'
                    : 'Additional Resident'
                }
              />
            </ProfileSection>
          </motion.div>

          {/* Community Information */}
          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={ApartmentOutlinedIcon}
              title="Community Information"
              description="Your apartment organization"
            >
              <ProfileField
                icon={ApartmentOutlinedIcon}
                label="Apartment Community"
                value={resident?.organization_name}
              />

              <ProfileField
                icon={ApartmentRoundedIcon}
                label="Organization Type"
                value={formatLabel(resident?.organization_type)}
              />
            </ProfileSection>
          </motion.div>

          {/* Account Information */}
          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={ShieldOutlinedIcon}
              title="Account Information"
              description="Your account and flat status"
            >
              <ProfileField
                icon={PersonOutlineRoundedIcon}
                label="Account Role"
                value={formatLabel(resident?.role)}
              />

              <ProfileField
                icon={MeetingRoomOutlinedIcon}
                label="Flat Status"
                value={resident?.flat_is_active ? 'Active' : 'Inactive'}
              />

              <Stack direction="row" alignItems="flex-start" spacing={1.4}>
                <Box
                  sx={{
                    ...iconBoxSx,
                    width: 32,
                    height: 32,
                    bgcolor: isActive
                      ? 'rgba(34,197,94,0.10)'
                      : 'rgba(239,68,68,0.10)',
                    color: isActive ? '#22C55E' : '#F87171',
                  }}
                >
                  <ShieldOutlinedIcon sx={{ fontSize: 17 }} />
                </Box>

                <Box>
                  <Typography
                    sx={{
                      color: C.muted,
                      fontSize: 11,
                      mb: 0.6,
                    }}
                  >
                    Account Status
                  </Typography>

                  <Typography
                    sx={{
                      color: isActive ? '#22C55E' : '#F87171',
                      fontSize: 13,
                      fontWeight: 650,
                    }}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </Typography>
                </Box>
              </Stack>
            </ProfileSection>
          </motion.div>
        </Box>

        {/* Profile Update Information */}
        <motion.div variants={itemVariants}>
          <Box
            sx={{
              bgcolor: 'rgba(255,226,89,0.035)',
              border: '1px solid rgba(255,226,89,0.12)',
              borderRadius: '10px',
              p: { xs: 2, md: 2.5 },
            }}
          >
            <Stack direction="row" alignItems="flex-start" spacing={1.5}>
              <InfoOutlinedIcon
                sx={{
                  color: C.yellow,
                  fontSize: 21,
                  mt: 0.2,
                  flexShrink: 0,
                }}
              />

              <Box>
                <Typography
                  sx={{
                    color: C.text,
                    fontSize: 12.5,
                    fontWeight: 650,
                    mb: 0.6,
                  }}
                >
                  Need to update your residence details?
                </Typography>

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: 11.5,
                    lineHeight: 1.8,
                  }}
                >
                  Contact your Apartment Administrator to update your resident
                  profile, flat assignment, or primary resident responsibility.
                </Typography>
              </Box>
            </Stack>
          </Box>
        </motion.div>
      </Stack>
    </motion.div>
  );
}
