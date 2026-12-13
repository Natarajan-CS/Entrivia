
import { Box, Container, Typography, Stack } from '@mui/material';
import { motion, useReducedMotion } from 'motion/react';
import Navbar from '../layout/Navbar';
import { C, gradientText } from '../../theme/entriviaTheme';

export default function AuthLayout({
  eyebrow,
  title,
  description,
  children,
  maxWidth = 440,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: C.background,
        color: C.text,
      }}
    >
      <Navbar />

      <Container
        maxWidth="lg"
        sx={{
          minHeight: 'calc(100vh - 68px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          py: { xs: 5, md: 8 },
        }}
      >
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          style={{
            width: '100%',
            maxWidth,
            margin: '0 auto',
          }}
        >
          <Stack alignItems="center" spacing={1.2} sx={{ mb: 3 }}>
            <Typography
              sx={{
                color: C.yellow,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.13em',
                textTransform: 'uppercase',
              }}
            >
              {eyebrow}
            </Typography>

            <Typography
              component="h1"
              sx={{
                fontSize: { xs: 28, md: 32 },
                fontWeight: 750,
                letterSpacing: '-0.04em',
                textAlign: 'center',
              }}
            >
              {title}
              <Box component="span" sx={gradientText}>.</Box>
            </Typography>

            <Typography
              sx={{
                color: C.muted,
                fontSize: 13,
                lineHeight: 1.7,
                textAlign: 'center',
                maxWidth: 420,
              }}
            >
              {description}
            </Typography>
          </Stack>

          <Box
            sx={{
              bgcolor: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: '16px',
              p: { xs: 2.5, sm: 3.5 },
              boxShadow: '0 18px 55px rgba(0,0,0,0.18)',
            }}
          >
            {children}
          </Box>

          <Typography
            sx={{
              textAlign: 'center',
              color: C.muted,
              fontSize: 12,
              mt: 3,
            }}
          >
            Entrivia — Smart access for modern spaces
          </Typography>
        </motion.div>
      </Container>
    </Box>
  );
}
