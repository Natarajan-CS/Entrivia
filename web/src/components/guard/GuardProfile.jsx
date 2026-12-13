import {
  Box,
  Stack,
  Typography,
  Avatar,
  Chip,
  Divider,
} from '@mui/material';

import { motion, useReducedMotion } from 'motion/react';

import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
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
        <Typography sx={{ color: C.muted, fontSize: 11, mb: 0.6 }}>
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
          {value || 'Not provided'}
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

      <Divider sx={{ borderColor: C.border, my: 2.2 }} />

      <Stack spacing={2.5}>{children}</Stack>
    </Box>
  );
}

export default function GuardProfile({ guard }) {
  const reducedMotion = useReducedMotion();

  const guardName = guard?.full_name || 'Security Guard';
  const organizationName = guard?.organization_name || 'Organization';
  const isActive = guard?.is_active === true;

  const initials =
    guardName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0))
      .join('')
      .toUpperCase() || 'G';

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
            Security Guard Account
          </Typography>

          <Typography
            component="h1"
            sx={{
              color: C.text,
              fontSize: { xs: 24, sm: 28, md: 32 },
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
            View your security guard credentials, gate assignment, and
            organization details.
          </Typography>
        </motion.div>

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
                  Security Guard Identity
                </Typography>
              </Box>
            </Box>

            <Box sx={{ px: { xs: 2, md: 3 }, pb: { xs: 2, md: 3 } }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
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

                <Box sx={{ flex: 1, minWidth: 0, pb: 0.5 }}>
                  <Typography
                    sx={{
                      color: C.text,
                      fontSize: { xs: 21, md: 24 },
                      fontWeight: 750,
                      letterSpacing: '-0.03em',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {guardName}
                  </Typography>

                  <Typography
                    sx={{
                      color: C.muted,
                      fontSize: 12,
                      mt: 0.4,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {guard?.assigned_gate || 'Security Guard'}
                  </Typography>

                  <Typography
                    sx={{
                      color: C.yellow,
                      fontSize: 11,
                      fontWeight: 650,
                      mt: 0.7,
                    }}
                  >
                    {guard?.guard_code || 'Not provided'}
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

              <Divider sx={{ borderColor: C.border, my: 2.5 }} />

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
                  <BusinessOutlinedIcon
                    sx={{ color: C.yellow, fontSize: 19 }}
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

                <Typography sx={{ color: C.muted, fontSize: 11 }}>
                  {formatLabel(guard?.role)}
                </Typography>
              </Stack>
            </Box>
          </Box>
        </motion.div>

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
          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={PersonOutlineRoundedIcon}
              title="Personal Information"
              description="Your registered contact details"
            >
              <ProfileField
                icon={PersonOutlineRoundedIcon}
                label="Full Name"
                value={guard?.full_name}
              />

              <ProfileField
                icon={EmailOutlinedIcon}
                label="Email Address"
                value={guard?.email}
              />

              <ProfileField
                icon={PhoneOutlinedIcon}
                label="Phone Number"
                value={guard?.phone}
              />
            </ProfileSection>
          </motion.div>

          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={SecurityOutlinedIcon}
              title="Duty Assignment"
              description="Your gate and shift assignment"
            >
              <ProfileField
                icon={BadgeOutlinedIcon}
                label="Guard Code"
                value={guard?.guard_code}
              />

              <ProfileField
                icon={SecurityOutlinedIcon}
                label="Assigned Gate"
                value={guard?.assigned_gate}
              />

              <ProfileField
                icon={AccessTimeOutlinedIcon}
                label="Shift"
                value={guard?.shift}
              />
            </ProfileSection>
          </motion.div>

          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={BusinessOutlinedIcon}
              title="Organization Information"
              description="Your assigned workplace or community"
            >
              <ProfileField
                icon={BusinessOutlinedIcon}
                label="Organization Name"
                value={guard?.organization_name}
              />

              <ProfileField
                icon={ApartmentRoundedIcon}
                label="Organization Type"
                value={formatLabel(guard?.organization_type)}
              />
            </ProfileSection>
          </motion.div>

          <motion.div variants={itemVariants}>
            <ProfileSection
              icon={ShieldOutlinedIcon}
              title="Account Information"
              description="Your account role and duty status"
            >
              <ProfileField
                icon={PersonOutlineRoundedIcon}
                label="Account Role"
                value={formatLabel(guard?.role)}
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
                    sx={{ color: C.muted, fontSize: 11, mb: 0.6 }}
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
                  Need a shift or gate change?
                </Typography>

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: 11.5,
                    lineHeight: 1.8,
                  }}
                >
                  Contact your Organization Administrator to update your guard
                  profile, assigned gate, or duty shift.
                </Typography>
              </Box>
            </Stack>
          </Box>
        </motion.div>
      </Stack>
    </motion.div>
  );
}
