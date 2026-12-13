
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Stack,
  Chip,
} from '@mui/material';

import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from 'motion/react';

import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';

import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

import {
  C,
  gradientText,
  gradientButton,
} from '../theme/entriviaTheme';

const MotionBox = motion.create(Box);

const features = [
  {
    icon: QrCode2RoundedIcon,
    title: 'Smart QR Access',
    description:
      'Secure digital passes for employees, residents, and visitors with QR-based gate verification.',
  },
  {
    icon: HowToRegOutlinedIcon,
    title: 'Visitor Management',
    description:
      'Simplify visitor requests, invitations, and approval workflows in one platform.',
  },
  {
    icon: ShieldOutlinedIcon,
    title: 'Security Verification',
    description:
      'Help security teams validate authorized entry and exit with greater confidence.',
  },
];

const steps = [
  {
    number: '01',
    icon: BusinessOutlinedIcon,
    title: 'Register Organization',
    description:
      'Create an Entrivia account for your office or apartment.',
  },
  {
    number: '02',
    icon: VerifiedUserOutlinedIcon,
    title: 'Get Verified',
    description:
      'Your registration is reviewed by the platform Super Admin.',
  },
  {
    number: '03',
    icon: PeopleOutlineRoundedIcon,
    title: 'Manage People',
    description:
      'Add employees, residents, security guards, and administrators.',
  },
  {
    number: '04',
    icon: QrCode2RoundedIcon,
    title: 'Simplify Access',
    description:
      'Manage visitor approvals and verify QR passes at the gate.',
  },
];

const solutions = [
  {
    icon: BusinessOutlinedIcon,
    label: 'For Offices',
    badge: 'Corporate Campus',
    image: '/images/office-smart-campus.jpg',
    imageAlt: 'Modern corporate office tower and smart lobby turnstiles',
    title: 'A smarter workplace.',
    description:
      'Manage employee access, visitor approvals, and workplace entry from one secure platform.',
    points: [
      'Employee entry and exit',
      'Visitor approval workflows',
      'Security team verification',
    ],
  },
  {
    icon: ApartmentOutlinedIcon,
    label: 'For Apartments',
    badge: 'Residential Community',
    image: '/images/apartment-smart-community.jpg',
    imageAlt: 'Modern luxury apartment community and smart gatehouse',
    title: 'A safer community.',
    description:
      'Give residents a convenient way to manage visitors while keeping building access organized.',
    points: [
      'Resident access management',
      'Guest invitations and approvals',
      'Gate entry and exit records',
    ],
  },
];

function Reveal({ children, delay = 0, sx = {} }) {
  const reducedMotion = useReducedMotion();

  return (
    <MotionBox
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 22 }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.55,
        delay,
        ease: 'easeOut',
      }}
      sx={sx}
    >
      {children}
    </MotionBox>
  );
}

function SectionHeading({
  eyebrow,
  title,
  highlight,
  description,
}) {
  return (
    <Reveal sx={{ textAlign: 'center', mb: 5 }}>
      <Typography
        sx={{
          color: C.yellow,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          mb: 1.5,
        }}
      >
        {eyebrow}
      </Typography>

      <Typography
        component="h2"
        sx={{
          fontSize: { xs: 27, sm: 32, md: 38 },
          fontWeight: 800,
          letterSpacing: '-0.045em',
          lineHeight: 1.2,
        }}
      >
        {title}{' '}
        {highlight && (
          <Box component="span" sx={gradientText}>
            {highlight}
          </Box>
        )}
      </Typography>

      {description && (
        <Typography
          sx={{
            color: C.muted,
            fontSize: 13,
            lineHeight: 1.85,
            maxWidth: 530,
            mx: 'auto',
            mt: 2,
          }}
        >
          {description}
        </Typography>
      )}
    </Reveal>
  );
}

function HeroShowcase() {
  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 440,
        minHeight: 320,
        mx: 'auto',
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        border: `1px solid ${C.border}`,
        borderRadius: '22px',
        bgcolor: C.surface,
        overflow: 'hidden',
        backgroundImage:
          'radial-gradient(ellipse at 50% 45%, rgba(255,154,50,0.12), transparent 65%)',
      }}
    >
      {/* Decorative rings */}
      {[240, 190, 140].map((size) => (
        <Box
          key={size}
          sx={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: '50%',
            border: '1px solid rgba(255,226,89,0.12)',
          }}
        />
      ))}

      <MotionBox
        animate={{
          y: [0, -8, 0],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        sx={{
          width: 115,
          height: 115,
          borderRadius: '24px',
          background: C.gradient,
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 20px 65px rgba(255,154,50,0.18)',
          zIndex: 1,
        }}
      >
        <QrCode2RoundedIcon
          sx={{
            fontSize: 68,
            color: '#151515',
          }}
        />
      </MotionBox>

      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          position: 'absolute',
          bottom: 26,
          left: '50%',
          transform: 'translateX(-50%)',
          bgcolor: '#242428',
          border: `1px solid ${C.border}`,
          borderRadius: '10px',
          px: 2,
          py: 1.1,
          whiteSpace: 'nowrap',
          zIndex: 2,
        }}
      >
        <CheckCircleOutlineRoundedIcon
          sx={{ color: C.yellow, fontSize: 18 }}
        />
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 650,
            color: C.text,
          }}
        >
          Access verified
        </Typography>
      </Stack>

      <Box
        sx={{
          position: 'absolute',
          top: 23,
          left: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Box
          sx={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            bgcolor: C.yellow,
          }}
        />
        <Typography sx={{ fontSize: 11, color: C.muted }}>
          Entrivia Access System
        </Typography>
      </Box>
    </Box>
  );
}

export default function LandingPage() {
  const heroRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroY = useTransform(
    scrollYProgress,
    [0, 1],
    [0, reducedMotion ? 0 : 30]
  );

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: C.background,
        color: C.text,
        overflowX: 'hidden',
      }}
    >
      <Navbar />

      {/* HERO SECTION */}
      <Box
        ref={heroRef}
        component="section"
        sx={{
          position: 'relative',
          py: { xs: 9, md: 12 },
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 500,
            height: 500,
            top: -180,
            right: -180,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255,154,50,0.09), transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <Container maxWidth="lg">
          <Grid
            container
            spacing={{ xs: 6, md: 7 }}
            alignItems="center"
          >
            <Grid size={{ xs: 12, md: 7 }}>
              <Reveal>
                <Chip
                  label="SMART ENTRY & VISITOR MANAGEMENT"
                  size="small"
                  sx={{
                    color: C.yellow,
                    bgcolor: 'rgba(255,226,89,0.07)',
                    border: '1px solid rgba(255,226,89,0.2)',
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    mb: 3,
                  }}
                />

                <Typography
                  component="h1"
                  sx={{
                    fontSize: {
                      xs: 40,
                      sm: 50,
                      md: 58,
                      lg: 62,
                    },
                    fontWeight: 850,
                    letterSpacing: '-0.065em',
                    lineHeight: 1.1,
                  }}
                >
                  Smarter access.
                  <Box
                    component="span"
                    sx={{
                      ...gradientText,
                      display: 'block',
                    }}
                  >
                    Simpler spaces.
                  </Box>
                </Typography>

                <Typography
                  sx={{
                    color: C.muted,
                    fontSize: { xs: 13, sm: 14 },
                    lineHeight: 1.95,
                    maxWidth: 500,
                    mt: 3,
                  }}
                >
                  Entrivia brings entry, exit, and visitor
                  management into one streamlined platform
                  for offices and apartments.
                </Typography>

                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{
                    mt: 4,
                    alignItems: {
                      xs: 'stretch',
                      sm: 'center',
                    },
                  }}
                >
                  <Button
                    component={Link}
                    to="/register"
                    endIcon={<ArrowOutwardRoundedIcon />}
                    sx={{
                      ...gradientButton,
                      px: 3,
                      py: 1.35,
                      fontSize: 13,
                    }}
                  >
                    Get Started
                  </Button>

                  <Button
                    component={Link}
                    to="/#features"
                    endIcon={<ArrowForwardRoundedIcon />}
                    sx={{
                      color: C.text,
                      textTransform: 'none',
                      fontSize: 13,
                      px: 2.5,
                      py: 1.3,
                      border: `1px solid ${C.border}`,
                      borderRadius: '10px',
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.05)',
                      },
                    }}
                  >
                    Explore Features
                  </Button>
                </Stack>

                <Stack
                  direction="row"
                  flexWrap="wrap"
                  gap={1}
                  sx={{ mt: 4 }}
                >
                  {[
                    'QR-based access',
                    'Visitor approvals',
                    'Gate verification',
                  ].map((item) => (
                    <Stack
                      key={item}
                      direction="row"
                      alignItems="center"
                      spacing={0.7}
                    >
                      <CheckCircleOutlineRoundedIcon
                        sx={{
                          fontSize: 15,
                          color: C.yellow,
                        }}
                      />
                      <Typography
                        sx={{
                          color: C.muted,
                          fontSize: 11,
                        }}
                      >
                        {item}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Reveal>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <MotionBox style={{ y: heroY }}>
                <Reveal delay={0.15}>
                  <HeroShowcase />
                </Reveal>
              </MotionBox>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* FEATURES SECTION */}
      <Box
        id="features"
        component="section"
        sx={{
          py: { xs: 8, md: 10 },
          bgcolor: '#111114',
          scrollMarginTop: '80px',
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            eyebrow="Our Features"
            title="Everything you need for"
            highlight="smarter access."
            description="Powerful access-management tools designed to make daily operations simple, secure, and organized."
          />

          <Grid container spacing={2.5}>
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <Grid
                  key={feature.title}
                  size={{ xs: 12, sm: 6, md: 4 }}
                >
                  <Reveal delay={index * 0.08}>
                    <MotionBox
                      whileHover={
                        reducedMotion ? {} : { y: -4 }
                      }
                      transition={{ duration: 0.25 }}
                      sx={{
                        minHeight: 225,
                        height: '100%',
                        bgcolor: C.surface,
                        border: `1px solid ${C.border}`,
                        borderRadius: '15px',
                        p: 3,
                        '&:hover': {
                          borderColor: 'rgba(255,154,50,0.3)',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          display: 'grid',
                          placeItems: 'center',
                          borderRadius: '11px',
                          bgcolor: 'rgba(255,226,89,0.08)',
                          mb: 3,
                        }}
                      >
                        <Icon
                          sx={{
                            fontSize: 24,
                            color: C.yellow,
                          }}
                        />
                      </Box>

                      <Typography
                        sx={{
                          fontSize: 17,
                          fontWeight: 700,
                          mb: 1.3,
                        }}
                      >
                        {feature.title}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 13,
                          color: C.muted,
                          lineHeight: 1.8,
                        }}
                      >
                        {feature.description}
                      </Typography>
                    </MotionBox>
                  </Reveal>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* HOW IT WORKS */}
      <Box
        id="how-it-works"
        component="section"
        sx={{
          py: { xs: 8, md: 10 },
          scrollMarginTop: '80px',
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            eyebrow="Simple Process"
            title="How Entrivia"
            highlight="works."
            description="From organization registration to gate verification, get started with a straightforward process."
          />

          <Grid container spacing={2.5}>
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <Grid
                  key={step.number}
                  size={{ xs: 12, sm: 6, md: 3 }}
                >
                  <Reveal delay={index * 0.07}>
                    <MotionBox
                      whileHover={reducedMotion ? {} : { y: -4 }}
                      transition={{ duration: 0.25 }}
                      sx={{
                        height: '100%',
                        minHeight: 215,
                        p: 2.7,
                        borderRadius: '14px',
                        bgcolor: C.surface,
                        border: `1px solid ${C.border}`,
                        transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
                        '&:hover': {
                          borderColor: 'rgba(255,154,50,0.45)',
                          boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
                        },
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 3 }}
                      >
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            display: 'grid',
                            placeItems: 'center',
                            bgcolor: 'rgba(255,226,89,0.08)',
                            borderRadius: '10px',
                          }}
                        >
                          <Icon
                            sx={{
                              fontSize: 22,
                              color: C.yellow,
                            }}
                          />
                        </Box>

                        <Typography
                          sx={{
                            ...gradientText,
                            fontSize: 20,
                            fontWeight: 800,
                          }}
                        >
                          {step.number}
                        </Typography>
                      </Stack>

                      <Typography
                        sx={{
                          fontSize: 15,
                          fontWeight: 700,
                          mb: 1.2,
                        }}
                      >
                        {step.title}
                      </Typography>

                      <Typography
                        sx={{
                          color: C.muted,
                          fontSize: 12,
                          lineHeight: 1.85,
                        }}
                      >
                        {step.description}
                      </Typography>
                    </MotionBox>
                  </Reveal>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* SOLUTIONS */}
      <Box
        id="solutions"
        component="section"
        sx={{
          py: { xs: 8, md: 10 },
          bgcolor: '#111114',
          scrollMarginTop: '80px',
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            eyebrow="Our Solutions"
            title="Built for"
            highlight="modern spaces."
            description="One flexible platform, tailored to the needs of workplaces and residential communities."
          />

          <Grid container spacing={2.5}>
            {solutions.map((solution, index) => {
              const Icon = solution.icon;

              return (
                <Grid
                  key={solution.label}
                  size={{ xs: 12, md: 6 }}
                >
                  <Reveal delay={index * 0.1}>
                    <MotionBox
                      whileHover={
                        reducedMotion ? {} : { y: -4 }
                      }
                      transition={{ duration: 0.25 }}
                      sx={{
                        minHeight: 260,
                        height: '100%',
                        overflow: 'hidden',
                        bgcolor: C.surface,
                        border: `1px solid ${C.border}`,
                        borderRadius: '18px',
                        backgroundImage: C.gradientSoft,
                        transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
                        '&:hover': {
                          borderColor: 'rgba(255,154,50,0.45)',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
                        },
                        '&:hover .solution-cover': {
                          transform: reducedMotion ? 'none' : 'scale(1.04)',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          position: 'relative',
                          height: 205,
                          overflow: 'hidden',
                          borderBottom: `1px solid ${C.border}`,
                        }}
                      >
                        <Box
                          component="img"
                          src={solution.image}
                          alt={solution.imageAlt}
                          loading="lazy"
                          className="solution-cover"
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            transition:
                              'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            background:
                              'linear-gradient(180deg, rgba(13,13,15,0.12) 0%, rgba(26,26,30,0.88) 100%)',
                          }}
                        />
                        <Chip
                          label={solution.badge}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 14,
                            left: 14,
                            bgcolor: 'rgba(13,13,15,0.72)',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(255,226,89,0.28)',
                            color: C.yellow,
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: '0.03em',
                          }}
                        />
                      </Box>

                      <Box sx={{ p: { xs: 3, md: 3.5 } }}>
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1.5}
                          sx={{ mb: 2.5 }}
                        >
                        <Box
                          sx={{
                            width: 43,
                            height: 43,
                            borderRadius: '11px',
                            display: 'grid',
                            placeItems: 'center',
                            bgcolor: 'rgba(255,226,89,0.09)',
                          }}
                        >
                          <Icon
                            sx={{
                              color: C.yellow,
                              fontSize: 23,
                            }}
                          />
                        </Box>

                        <Typography
                          sx={{
                            color: C.amber,
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: '0.07em',
                            textTransform: 'uppercase',
                          }}
                        >
                          {solution.label}
                        </Typography>
                      </Stack>

                      <Typography
                        sx={{
                          fontSize: 22,
                          fontWeight: 750,
                          letterSpacing: '-0.03em',
                          mb: 1.3,
                        }}
                      >
                        {solution.title}
                      </Typography>

                      <Typography
                        sx={{
                          color: C.muted,
                          fontSize: 13,
                          lineHeight: 1.8,
                          mb: 2.5,
                        }}
                      >
                        {solution.description}
                      </Typography>

                      <Stack spacing={1.2}>
                        {solution.points.map((point) => (
                          <Stack
                            key={point}
                            direction="row"
                            spacing={1}
                            alignItems="center"
                          >
                            <CheckCircleOutlineRoundedIcon
                              sx={{
                                color: C.yellow,
                                fontSize: 17,
                              }}
                            />
                            <Typography
                              sx={{
                                fontSize: 12,
                                color: C.text,
                              }}
                            >
                              {point}
                            </Typography>
                          </Stack>
                        ))}
                      </Stack>
                      </Box>
                    </MotionBox>
                  </Reveal>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* FINAL CALL TO ACTION */}
      <Box
        component="section"
        sx={{
          py: { xs: 8, md: 10 },
        }}
      >
        <Container maxWidth="lg">
          <Reveal>
            <Box
              sx={{
                position: 'relative',
                textAlign: 'center',
                overflow: 'hidden',
                border: '1px solid rgba(255,154,50,0.22)',
                borderRadius: '20px',
                px: { xs: 3, md: 7 },
                py: { xs: 6, md: 8 },
                bgcolor: C.surface,
                backgroundImage:
                  'radial-gradient(ellipse at 50% 100%, rgba(255,154,50,0.12), transparent 65%)',
              }}
            >
              <Typography
                component="h2"
                sx={{
                  fontSize: { xs: 27, md: 37 },
                  fontWeight: 800,
                  letterSpacing: '-0.045em',
                  lineHeight: 1.25,
                }}
              >
                Ready to simplify
                <Box component="span" sx={gradientText}>
                  {' '}access?
                </Box>
              </Typography>

              <Typography
                sx={{
                  color: C.muted,
                  fontSize: 13,
                  lineHeight: 1.85,
                  maxWidth: 450,
                  mx: 'auto',
                  mt: 2,
                  mb: 3.5,
                }}
              >
                Bring your people, visitors, and gate operations
                together with Entrivia.
              </Typography>

              <Button
                component={Link}
                to="/register"
                endIcon={<ArrowOutwardRoundedIcon />}
                sx={{
                  ...gradientButton,
                  px: 3.5,
                  py: 1.4,
                  fontSize: 13,
                }}
              >
                Register Your Organization
              </Button>
            </Box>
          </Reveal>
        </Container>
      </Box>

      {/* REUSABLE FOOTER COMPONENT */}
      <Footer />
    </Box>
  );
}
