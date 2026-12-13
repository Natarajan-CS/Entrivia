
import { useEffect, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Container,
  Box,
  Typography,
  Button,
  IconButton,
  Drawer,
  Stack,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';

import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';

import {
  C,
  gradientButton,
  gradientText,
} from '../../theme/entriviaTheme';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Solutions', to: '/#solutions' },
];

export default function Navbar() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState(() =>
    location.pathname === '/'
      ? location.hash
        ? `/${location.hash}`
        : '/'
      : ''
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginAnchor, setLoginAnchor] = useState(null);

  const loginOpen = Boolean(loginAnchor);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      if (location.pathname !== '/') return;

      const sectionIds = ['solutions', 'how-it-works', 'features'];
      let current = '/';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 180) {
          current = `/#${id}`;
          break;
        }
      }
      setActiveNav(current);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setLoginAnchor(null);
    if (location.pathname === '/') {
      setActiveNav(location.hash ? `/${location.hash}` : '/');
    } else {
      setActiveNav('');
    }
  }, [location.pathname, location.hash]);

  const handleNavigation = (event, to) => {
    setMobileOpen(false);
    setLoginAnchor(null);

    if (to === '/' && location.pathname === '/') {
      event.preventDefault();
      setActiveNav('/');
      window.history.replaceState(null, '', '/');
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      return;
    }

    if (to.includes('#') && location.pathname === '/') {
      const sectionId = to.split('#')[1];
      const section = document.getElementById(sectionId);

      if (section) {
        event.preventDefault();
        setActiveNav(to);
        window.history.replaceState(null, '', to);

        section.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  };

  const renderNavLink = (item, mobile = false) => {
    const active = location.pathname === '/' && activeNav === item.to;

    return (
      <Box
        key={item.label}
        component={Link}
        to={item.to}
        onClick={(event) => handleNavigation(event, item.to)}
        sx={{
          position: 'relative',
          textDecoration: 'none',
          color: active ? C.text : C.muted,
          fontSize: mobile ? 17 : 13,
          fontWeight: active ? 650 : 500,
          whiteSpace: 'nowrap',
          py: 1,
          transition: 'color 0.25s ease',

          '&:hover': {
            color: C.yellow,
          },

          '&::after': mobile
            ? {}
            : {
                content: '""',
                position: 'absolute',
                bottom: 2,
                left: 0,
                width: active ? '100%' : '0%',
                height: 2,
                borderRadius: 2,
                background: C.gradient,
                transition: 'width 0.3s ease',
              },

          '&:hover::after': {
            width: '100%',
          },
        }}
      >
        {item.label}
      </Box>
    );
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: scrolled
            ? 'rgba(13,13,15,0.94)'
            : C.background,
          backdropFilter: 'blur(18px)',
          borderBottom: `1px solid ${C.border}`,
          transition: 'background 0.3s ease',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Container maxWidth="xl">
          <Toolbar
            disableGutters
            sx={{
              minHeight: { xs: 62, md: 68 },
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr auto',
                md: '1fr auto 1fr',
              },
              alignItems: 'center',
              columnGap: { md: 3, lg: 5 },
              px: { xs: 1, md: 2 },
            }}
          >
            {/* LEFT - LOGO */}
            <Box
              component={Link}
              to="/"
              onClick={(event) => handleNavigation(event, '/')}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifySelf: 'start',
                textDecoration: 'none',
              }}
            >
              <Typography
                sx={{
                  fontSize: { xs: 21, md: 23 },
                  fontWeight: 800,
                  letterSpacing: '-1px',
                  color: C.text,
                  lineHeight: 1,
                }}
              >
                Entrivia
                <Box component="span" sx={gradientText}>
                  .
                </Box>
              </Typography>
            </Box>

            {/* CENTER - NAVIGATION */}
            <Stack
              direction="row"
              alignItems="center"
              spacing={{ md: 2.5, lg: 3.5 }}
              sx={{
                display: { xs: 'none', md: 'flex' },
                justifySelf: 'center',
              }}
            >
              {navItems.map((item) => renderNavLink(item))}
            </Stack>

            {/* RIGHT - LOGIN AND GET STARTED */}
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.5}
              sx={{
                display: { xs: 'none', md: 'flex' },
                justifySelf: 'end',
              }}
            >
              <Button
                onClick={(event) => {
                  setLoginAnchor(event.currentTarget);
                }}
                endIcon={
                  <KeyboardArrowDownRoundedIcon
                    sx={{
                      transform: loginOpen
                        ? 'rotate(180deg)'
                        : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                    }}
                  />
                }
                aria-haspopup="menu"
                aria-expanded={loginOpen ? 'true' : undefined}
                sx={{
                  color: C.text,
                  fontSize: 13,
                  fontWeight: 500,
                  textTransform: 'none',
                  px: 1.5,
                  py: 1,
                  borderRadius: '9px',
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.06)',
                  },
                }}
              >
                Login
              </Button>

              <Button
                component={Link}
                to="/register"
                endIcon={
                  <ArrowOutwardRoundedIcon
                    sx={{ fontSize: 17 }}
                  />
                }
                sx={{
                  ...gradientButton,
                  px: 2.5,
                  py: 1.05,
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                }}
              >
                Get Started
              </Button>
            </Stack>

            {/* MOBILE MENU BUTTON */}
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              sx={{
                display: { xs: 'flex', md: 'none' },
                justifySelf: 'end',
                color: C.text,
              }}
            >
              <MenuRoundedIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      {/* DESKTOP LOGIN DROPDOWN */}
      <Menu
        anchorEl={loginAnchor}
        open={loginOpen}
        onClose={() => setLoginAnchor(null)}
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
              bgcolor: C.surface,
              color: C.text,
              border: `1px solid ${C.border}`,
              borderRadius: '12px',
              minWidth: 190,
              mt: 1,
              boxShadow: '0 14px 40px rgba(0,0,0,0.35)',
            },
          },
        }}
      >
        <MenuItem
          component={Link}
          to="/login"
          onClick={() => setLoginAnchor(null)}
          sx={{
            py: 1.3,
            fontSize: 13,
            '&:hover': {
              bgcolor: 'rgba(255,226,89,0.07)',
            },
          }}
        >
          <ListItemIcon>
            <PersonOutlineRoundedIcon
              sx={{ color: C.yellow, fontSize: 20 }}
            />
          </ListItemIcon>
          <ListItemText>Employee Login</ListItemText>
        </MenuItem>

        <MenuItem
          component={Link}
          to="/resident/login"
          onClick={() => setLoginAnchor(null)}
          sx={{
            py: 1.3,
            fontSize: 13,
            '&:hover': {
              bgcolor: 'rgba(255,226,89,0.07)',
            },
          }}
        >
          <ListItemIcon>
            <ApartmentOutlinedIcon
              sx={{ color: C.yellow, fontSize: 20 }}
            />
          </ListItemIcon>
          <ListItemText>Resident Login</ListItemText>
        </MenuItem>

        <MenuItem
          component={Link}
          to="/guard/login"
          onClick={() => setLoginAnchor(null)}
          sx={{
            py: 1.3,
            fontSize: 13,
            '&:hover': {
              bgcolor: 'rgba(255,226,89,0.07)',
            },
          }}
        >
          <ListItemIcon>
            <SecurityOutlinedIcon
              sx={{ color: C.yellow, fontSize: 20 }}
            />
          </ListItemIcon>
          <ListItemText>Guard Login</ListItemText>
        </MenuItem>

        <MenuItem
          component={Link}
          to="/admin/login"
          onClick={() => setLoginAnchor(null)}
          sx={{
            py: 1.3,
            fontSize: 13,
            '&:hover': {
              bgcolor: 'rgba(255,226,89,0.07)',
            },
          }}
        >
          <ListItemIcon>
            <AdminPanelSettingsOutlinedIcon
              sx={{ color: C.amber, fontSize: 20 }}
            />
          </ListItemIcon>
          <ListItemText>Admin Login</ListItemText>
        </MenuItem>
      </Menu>

      {/* MOBILE DRAWER */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 340 },
              bgcolor: C.background,
              color: C.text,
              px: 3,
              pt: 10,
            },
          },
        }}
      >
        <IconButton
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          sx={{
            position: 'absolute',
            top: 20,
            right: 20,
            color: C.text,
          }}
        >
          <CloseRoundedIcon />
        </IconButton>

        <motion.div
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 15 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Stack spacing={2.5}>
            {navItems.map((item) => renderNavLink(item, true))}

            <Box
              sx={{
                borderTop: `1px solid ${C.border}`,
                pt: 3,
              }}
            >
              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 11,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  mb: 2,
                }}
              >
                Login
              </Typography>

              <Stack spacing={1}>
                <Button
                  component={Link}
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  startIcon={<PersonOutlineRoundedIcon />}
                  sx={{
                    color: C.text,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    py: 1.2,
                  }}
                >
                  Employee Login
                </Button>

                <Button
                  component={Link}
                  to="/resident/login"
                  onClick={() => setMobileOpen(false)}
                  startIcon={<ApartmentOutlinedIcon />}
                  sx={{
                    color: C.text,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    py: 1.2,
                  }}
                >
                  Resident Login
                </Button>

                <Button
                  component={Link}
                  to="/guard/login"
                  onClick={() => setMobileOpen(false)}
                  startIcon={<SecurityOutlinedIcon />}
                  sx={{
                    color: C.text,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    py: 1.2,
                  }}
                >
                  Guard Login
                </Button>

                <Button
                  component={Link}
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  startIcon={
                    <AdminPanelSettingsOutlinedIcon />
                  }
                  sx={{
                    color: C.text,
                    textTransform: 'none',
                    justifyContent: 'flex-start',
                    py: 1.2,
                  }}
                >
                  Admin Login
                </Button>
              </Stack>
            </Box>

            <Button
              component={Link}
              to="/register"
              onClick={() => setMobileOpen(false)}
              endIcon={<ArrowOutwardRoundedIcon />}
              sx={{
                ...gradientButton,
                py: 1.4,
                mt: 1,
              }}
            >
              Get Started
            </Button>
          </Stack>
        </motion.div>
      </Drawer>
    </>
  );
}
