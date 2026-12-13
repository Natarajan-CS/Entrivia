
import { Link as RouterLink } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';

import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Paper,
} from '@mui/material';

import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';

import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

const colors = {
  bg: '#071525',
  secondary: '#0B1D30',
  card: '#10243A',
  cyan: '#06B6D4',
  cyanLight: '#67E8F9',
  white: '#F8FAFC',
  muted: '#94B8CA',
  border: 'rgba(103,232,249,0.18)',
};

const NotFoundPage = () => {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <Navbar />

      <Box
        sx={{
          minHeight: '85vh',
          bgcolor: colors.bg,
          background:
            'linear-gradient(135deg, #071525 0%, #0B2035 55%, #102A40 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: { xs: 7, md: 10 },
          px: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* BACKGROUND GLOW */}
        <Box
          sx={{
            position: 'absolute',
            width: 550,
            height: 550,
            top: -220,
            right: -200,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(6,182,212,0.17), transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <Box
          sx={{
            position: 'absolute',
            width: 450,
            height: 450,
            bottom: -230,
            left: -170,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(34,211,238,0.10), transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <Container
          maxWidth="md"
          sx={{
            position: 'relative',
            zIndex: 1,
          }}
        >
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 35 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.65,
            }}
          >
            <Paper
              elevation={0}
              sx={{
                textAlign: 'center',
                p: {
                  xs: 4,
                  sm: 6,
                  md: 8,
                },
                bgcolor: 'rgba(16,36,58,0.85)',
                backdropFilter: 'blur(18px)',
                border: `1px solid ${colors.border}`,
                borderRadius: 5,
                boxShadow:
                  '0 25px 70px rgba(0,0,0,0.28)',
              }}
            >
              {/* ICON */}
              <motion.div
                animate={
                  reduceMotion
                    ? {}
                    : {
                        y: [0, -10, 0],
                      }
                }
                transition={{
                  duration: 3,
                  repeat: reduceMotion ? 0 : Infinity,
                  ease: 'easeInOut',
                }}
              >
                <Box
                  sx={{
                    width: 86,
                    height: 86,
                    mx: 'auto',
                    mb: 3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: 'rgba(6,182,212,0.12)',
                    border: `1px solid ${colors.border}`,
                    borderRadius: '50%',
                  }}
                >
                  <SearchOffOutlinedIcon
                    sx={{
                      fontSize: 43,
                      color: colors.cyanLight,
                    }}
                  />
                </Box>
              </motion.div>

              {/* 404 HEADING */}
              <Typography
                component="h1"
                sx={{
                  fontSize: {
                    xs: '6rem',
                    sm: '8rem',
                    md: '10rem',
                  },
                  fontWeight: 900,
                  lineHeight: 1,
                  letterSpacing: '-0.06em',
                  background:
                    'linear-gradient(135deg, #06B6D4, #67E8F9)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textShadow:
                    '0 0 60px rgba(6,182,212,0.12)',
                  mb: 2,
                }}
              >
                404
              </Typography>

              <Typography
                variant="h4"
                sx={{
                  color: colors.white,
                  fontWeight: 800,
                  fontSize: {
                    xs: '1.5rem',
                    sm: '2rem',
                  },
                  mb: 2,
                }}
              >
                Oops! Page Not Found
              </Typography>

              <Typography
                sx={{
                  color: colors.muted,
                  maxWidth: 480,
                  mx: 'auto',
                  fontSize: {
                    xs: 14,
                    sm: 16,
                  },
                  lineHeight: 1.9,
                  mb: 4,
                }}
              >
                The page you're looking for doesn't exist
                or may have been moved. Don't worry,
                you can return to Entrivia and continue
                exploring.
              </Typography>

              {/* NAVIGATION BUTTONS */}
              <Stack
                direction={{
                  xs: 'column',
                  sm: 'row',
                }}
                spacing={2}
                justifyContent="center"
              >
                <Button
                  component={RouterLink}
                  to="/"
                  variant="contained"
                  size="large"
                  startIcon={<HomeOutlinedIcon />}
                  sx={{
                    px: 4,
                    py: 1.5,
                    bgcolor: colors.cyan,
                    color: colors.bg,
                    fontWeight: 800,
                    borderRadius: 2.5,
                    textTransform: 'none',
                    '&:hover': {
                      bgcolor: '#22D3EE',
                      transform: 'translateY(-2px)',
                    },
                    transition: 'all 0.3s ease',
                  }}
                >
                  Back to Home
                </Button>

                <Button
                  component={RouterLink}
                  to="/login"
                  variant="outlined"
                  size="large"
                  startIcon={<ArrowBackOutlinedIcon />}
                  sx={{
                    px: 4,
                    py: 1.5,
                    borderColor: colors.border,
                    color: colors.cyanLight,
                    fontWeight: 700,
                    borderRadius: 2.5,
                    textTransform: 'none',
                    '&:hover': {
                      borderColor: colors.cyan,
                      bgcolor: 'rgba(6,182,212,0.08)',
                    },
                  }}
                >
                  Go to Login
                </Button>
              </Stack>

              {/* BOTTOM TEXT */}
              <Typography
                sx={{
                  color: colors.muted,
                  fontSize: 12,
                  mt: 5,
                }}
              >
                Error Code: 404 | Entrivia Smart Entry
                Management
              </Typography>
            </Paper>
          </motion.div>
        </Container>
      </Box>

      <Footer />
    </>
  );
};

export default NotFoundPage;
