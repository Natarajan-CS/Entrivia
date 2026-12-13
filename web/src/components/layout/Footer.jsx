
import {
  Box,
  Container,
  Typography,
  Stack,
  Grid,
  IconButton,
  Divider,
} from '@mui/material';

import { Link, useLocation } from 'react-router-dom';

import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';

import { C, gradientText } from '../../theme/entriviaTheme';

const exploreLinks = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Solutions', to: '/#solutions' },
];

const platformLinks = [
  { label: 'Employee Login', to: '/login' },
  { label: 'Resident Login', to: '/resident/login' },
  { label: 'Guard Login', to: '/guard/login' },
  { label: 'Admin Login', to: '/admin/login' },
  { label: 'Get Started', to: '/register' },
];

export default function Footer() {
  const location = useLocation();
  const year = new Date().getFullYear();

  const handleNavigation = (event, to) => {
    if (location.pathname !== '/') return;

    if (to === '/') {
      event.preventDefault();
      window.history.replaceState(null, '', '/');
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
      return;
    }

    if (to.includes('#')) {
      const id = to.split('#')[1];
      const section = document.getElementById(id);

      if (section) {
        event.preventDefault();
        window.history.replaceState(null, '', to);
        section.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }
  };

  const FooterLink = ({ label, to }) => (
    <Box
      component={Link}
      to={to}
      onClick={(event) => handleNavigation(event, to)}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        width: 'fit-content',
        color: C.muted,
        textDecoration: 'none',
        fontSize: 13,
        fontWeight: 450,
        transition: 'color .25s ease, transform .25s ease',
        '&:hover': {
          color: C.yellow,
          transform: 'translateX(3px)',
        },
        '&:hover .footer-arrow': {
          opacity: 1,
          transform: 'translate(0, 0)',
        },
      }}
    >
      {label}

      <ArrowOutwardRoundedIcon
        className="footer-arrow"
        sx={{
          fontSize: 14,
          opacity: 0,
          transform: 'translate(-3px, 3px)',
          transition: 'all .25s ease',
        }}
      />
    </Box>
  );

  const scrollToTop = () => {
    window.history.replaceState(
      null,
      '',
      location.pathname + location.search
    );

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <Box
      component="footer"
      sx={{
        position: 'relative',
        bgcolor: '#101013',
        borderTop: `1px solid ${C.border}`,
        color: C.text,
        overflow: 'hidden',
      }}
    >
      {/* Subtle gradient glow */}
      <Box
        sx={{
          position: 'absolute',
          top: -150,
          left: '5%',
          width: 340,
          height: 260,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255,154,50,0.08), transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <Container
        maxWidth="xl"
        sx={{
          position: 'relative',
          px: { xs: 3, md: 5 },
        }}
      >
        {/* Main Footer */}
        <Grid
          container
          spacing={{ xs: 4, md: 5 }}
          sx={{
            py: { xs: 6, md: 7 },
          }}
        >
          {/* Brand */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={2} alignItems="flex-start">
              <Box
                component={Link}
                to="/"
                onClick={(event) =>
                  handleNavigation(event, '/')
                }
                sx={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Typography
                  sx={{
                    color: C.text,
                    fontSize: 25,
                    fontWeight: 800,
                    letterSpacing: '-1.2px',
                  }}
                >
                  Entrivia
                  <Box component="span" sx={gradientText}>
                    .
                  </Box>
                </Typography>
              </Box>

              <Typography
                sx={{
                  color: C.text,
                  fontSize: 15,
                  fontWeight: 650,
                  letterSpacing: '-0.2px',
                }}
              >
                Smarter access. Simpler spaces.
              </Typography>

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 13,
                  lineHeight: 1.9,
                  maxWidth: 340,
                }}
              >
                A modern entry, exit and visitor management
                platform built for offices and apartments.
                Secure every entrance, simplify approvals,
                and manage access effortlessly.
              </Typography>

              {/* Feature Badges */}
              <Stack
                direction="row"
                flexWrap="wrap"
                gap={1}
                sx={{ pt: 0.5 }}
              >
                {[
                  {
                    label: 'QR Access',
                    icon: QrCode2RoundedIcon,
                  },
                  {
                    label: 'Secure Entry',
                    icon: ShieldOutlinedIcon,
                  },
                  {
                    label: 'Smart Spaces',
                    icon: ApartmentOutlinedIcon,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <Stack
                      key={item.label}
                      direction="row"
                      alignItems="center"
                      spacing={0.7}
                      sx={{
                        px: 1.3,
                        py: 0.8,
                        border: `1px solid ${C.border}`,
                        borderRadius: '8px',
                        bgcolor: 'rgba(255,255,255,0.025)',
                      }}
                    >
                      <Icon
                        sx={{
                          color: C.amber,
                          fontSize: 15,
                        }}
                      />

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: C.muted,
                          fontWeight: 500,
                        }}
                      >
                        {item.label}
                      </Typography>
                    </Stack>
                  );
                })}
              </Stack>
            </Stack>
          </Grid>

          {/* Explore */}
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <Stack spacing={2}>
              <Typography
                sx={{
                  color: C.text,
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Explore
              </Typography>

              <Stack spacing={1.6}>
                {exploreLinks.map((item) => (
                  <FooterLink
                    key={item.label}
                    {...item}
                  />
                ))}
              </Stack>
            </Stack>
          </Grid>

          {/* Platform */}
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <Stack spacing={2}>
              <Typography
                sx={{
                  color: C.text,
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Platform
              </Typography>

              <Stack spacing={1.6}>
                {platformLinks.map((item) => (
                  <FooterLink
                    key={item.label}
                    {...item}
                  />
                ))}
              </Stack>
            </Stack>
          </Grid>

          {/* Back to top */}
          <Grid size={{ xs: 12, sm: 4, md: 2 }}>
            <Stack
              alignItems={{
                xs: 'flex-start',
                sm: 'flex-end',
              }}
              spacing={1.5}
            >
              <IconButton
                onClick={scrollToTop}
                aria-label="Back to top"
                sx={{
                  width: 43,
                  height: 43,
                  color: C.yellow,
                  border: `1px solid ${C.border}`,
                  borderRadius: '11px',
                  bgcolor: 'rgba(255,226,89,0.05)',
                  transition: 'all .3s ease',
                  '&:hover': {
                    bgcolor: 'rgba(255,226,89,0.12)',
                    borderColor: C.amber,
                    transform: 'translateY(-4px)',
                  },
                }}
              >
                <KeyboardArrowUpRoundedIcon />
              </IconButton>

              <Typography
                sx={{
                  fontSize: 11,
                  color: C.muted,
                }}
              >
                Back to top
              </Typography>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ borderColor: C.border }} />

        {/* Bottom Footer */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{
            py: 2.5,
          }}
        >
          <Typography
            sx={{
              fontSize: 11,
              color: C.muted,
              textAlign: 'center',
            }}
          >
            © {year} Entrivia. All rights reserved.
          </Typography>

          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 600,
              textAlign: 'center',
              ...gradientText,
            }}
          >
            Built for smarter spaces.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
