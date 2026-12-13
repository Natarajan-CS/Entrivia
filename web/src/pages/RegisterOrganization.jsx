
import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Grid,
  Stepper,
  Step,
  StepLabel,
  Alert,
  MenuItem,
  FormControlLabel,
  Checkbox,
  CircularProgress,
} from '@mui/material';

import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';

import AuthLayout from '../components/common/AuthLayout';
import { C, gradientButton } from '../theme/entriviaTheme';
import {
  inputSx,
  secondaryButtonSx,
} from '../theme/formStyles';

import { API_URL } from '../services/api';

const steps = [
  'Organization Type',
  'Organization Details',
  'Primary Admin',
];

const initialForm = {
  organizationType: '',
  organizationName: '',
  organizationEmail: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  officeIndustry: '',
  apartmentBlocks: '',
  apartmentFlats: '',
  adminName: '',
  adminEmail: '',
  adminPhone: '',
  password: '',
  confirmPassword: '',
};

const fieldNames = {
  organizationName: 'Organization name',
  organizationEmail: 'Organization email',
  phone: 'Phone number',
  address: 'Address',
  city: 'City',
  state: 'State',
  postalCode: 'Postal code',
  officeIndustry: 'Industry',
  apartmentBlocks: 'Number of blocks',
  apartmentFlats: 'Number of flats',
  adminName: 'Primary admin name',
  adminEmail: 'Primary admin email',
  adminPhone: 'Primary admin phone',
  password: 'Password',
  confirmPassword: 'Confirm password',
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterOrganization() {
  const [activeStep, setActiveStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [registrationResult, setRegistrationResult] = useState(null);

  const isOffice = form.organizationType === 'office';
  const isApartment = form.organizationType === 'apartment';

  const update = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
    setError('');
  };

  const handleChange = (event) => {
    update(event.target.name, event.target.value);
  };

  // Validate the current registration step.
  const validateStep = () => {
    if (activeStep === 0) {
      if (!form.organizationType) {
        return 'Please select Office or Apartment.';
      }
    }

    if (activeStep === 1) {
      const required = [
        'organizationName',
        'organizationEmail',
        'phone',
        'address',
        'city',
        'state',
        'postalCode',
        ...(isOffice ? ['officeIndustry'] : []),
        ...(isApartment
          ? ['apartmentBlocks', 'apartmentFlats']
          : []),
      ];

      const missing = required.find(
        (name) => !String(form[name]).trim()
      );

      if (missing) {
        return `Please enter ${fieldNames[missing].toLowerCase()}.`;
      }

      if (form.organizationName.trim().length < 2) {
        return 'Organization name must contain at least 2 characters.';
      }

      if (form.organizationName.trim().length > 150) {
        return 'Organization name cannot exceed 150 characters.';
      }

      if (!emailPattern.test(form.organizationEmail.trim())) {
        return 'Enter a valid organization email address.';
      }

      if (form.phone.trim().length > 30) {
        return 'Phone number cannot exceed 30 characters.';
      }

      if (
        isApartment &&
        (!Number.isInteger(Number(form.apartmentBlocks)) ||
          Number(form.apartmentBlocks) < 1 ||
          !Number.isInteger(Number(form.apartmentFlats)) ||
          Number(form.apartmentFlats) < 1)
      ) {
        return 'Enter valid positive numbers for blocks and flats.';
      }
    }

    if (activeStep === 2) {
      const required = [
        'adminName',
        'adminEmail',
        'adminPhone',
        'password',
        'confirmPassword',
      ];

      const missing = required.find(
        (name) => !String(form[name]).trim()
      );

      if (missing) {
        return `Please enter ${fieldNames[missing].toLowerCase()}.`;
      }

      if (form.adminName.trim().length < 2) {
        return 'Primary admin name must contain at least 2 characters.';
      }

      if (form.adminName.trim().length > 150) {
        return 'Primary admin name cannot exceed 150 characters.';
      }

      if (!emailPattern.test(form.adminEmail.trim())) {
        return 'Enter a valid primary admin email address.';
      }

      if (
        form.password.length < 12 ||
        form.password.length > 128
      ) {
        return 'Password must contain between 12 and 128 characters.';
      }

      if (form.password !== form.confirmPassword) {
        return 'Passwords do not match.';
      }

      if (!agreed) {
        return 'Please confirm that the information is accurate.';
      }
    }

    return '';
  };

  // Convert frontend form fields into the FastAPI schema.
  const buildPayload = () => {
    const fullAddress = [
      form.address,
      form.city,
      form.state,
      form.postalCode,
    ]
      .map((value) => value.trim())
      .filter(Boolean)
      .join(', ');

    return {
      organization_type: form.organizationType,
      organization_name: form.organizationName.trim(),
      organization_email: form.organizationEmail.trim().toLowerCase(),
      phone: form.phone.trim(),
      address: fullAddress,
      admin_name: form.adminName.trim(),
      admin_email: form.adminEmail.trim().toLowerCase(),
      admin_password: form.password,
    };
  };

  // Submit the organization to FastAPI.
  const submitRegistration = async () => {
    if (loading) return;

    setLoading(true);
    setError('');

    try {
      const payload = buildPayload();

      const response = await axios.post(
        `${API_URL}/organizations/register`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      );

      if (response.status === 201) {
        setRegistrationResult(response.data);
        setSubmitted(true);

        // Clear password fields after success.
        setForm((previous) => ({
          ...previous,
          password: '',
          confirmPassword: '',
        }));
      }
    } catch (err) {
      console.error('Organization registration failed:', err);

      if (err.response?.status === 409) {
        setError(
          err.response.data?.detail ||
          'This admin email is already registered.'
        );
      } else if (err.response?.status === 422) {
        const detail = err.response.data?.detail;

        if (Array.isArray(detail)) {
          setError(
            detail
              .map((item) => {
                const field = item.loc?.slice(1).join('.') || 'Field';
                return `${field}: ${item.msg}`;
              })
              .join(' | ')
          );
        } else {
          setError('Please check the registration details.');
        }
      } else if (err.response?.status === 500) {
        setError(
          'A server error occurred. Please try again later.'
        );
      } else if (err.code === 'ECONNABORTED') {
        setError(
          'The request timed out. Please check whether the registration was saved before trying again.'
        );
      } else if (!err.response) {
        setError(
          'Cannot connect to FastAPI. Check that the backend is running and CORS is configured. If the request may have reached the server, verify Supabase before retrying.'
        );
      } else {
        setError(
          'Registration failed. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (loading) return;

    const validationError = validateStep();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');

    if (activeStep < steps.length - 1) {
      setActiveStep((step) => step + 1);
      return;
    }

    await submitRegistration();
  };

  const handleBack = () => {
    if (loading) return;

    setError('');
    setActiveStep((step) => Math.max(0, step - 1));
  };

  const input = (label, name, options = {}) => (
    <TextField
      key={name}
      label={label}
      name={name}
      value={form[name]}
      onChange={handleChange}
      required
      fullWidth
      size="small"
      disabled={loading}
      type={options.type || 'text'}
      autoComplete={options.autoComplete}
      multiline={options.multiline || false}
      rows={options.rows}
      sx={inputSx}
      slotProps={
        options.type === 'number'
          ? { htmlInput: { min: 1, step: 1 } }
          : undefined
      }
    />
  );

  // Registration success screen.
  if (submitted) {
    return (
      <AuthLayout
        eyebrow="Registration Submitted"
        title="Registration Successful"
        description="Your organization has been submitted for review."
        maxWidth={500}
      >
        <Stack alignItems="center" spacing={2.5}>
          <CheckCircleOutlineRoundedIcon
            sx={{
              fontSize: 64,
              color: C.yellow,
            }}
          />

          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            Registration submitted successfully!
          </Typography>

          <Alert severity="success" sx={{ width: '100%' }}>
            Your organization has been registered and is
            awaiting Super Admin approval.
          </Alert>

          <Box
            sx={{
              width: '100%',
              p: 2.5,
              bgcolor: '#141417',
              border: `1px solid ${C.border}`,
              borderRadius: '12px',
            }}
          >
            <Typography
              sx={{
                fontSize: 12,
                color: C.muted,
                mb: 1.5,
              }}
            >
              Registration Details
            </Typography>

            <Typography
              sx={{
                fontSize: 17,
                fontWeight: 700,
                mb: 1,
              }}
            >
              {registrationResult?.organization_name}
            </Typography>

            <Typography
              sx={{
                fontSize: 13,
                color: C.muted,
                mb: 1,
              }}
            >
              Type: {registrationResult?.organization_type}
            </Typography>

            <Typography
              sx={{
                fontSize: 13,
                color: C.yellow,
                mb: 1,
              }}
            >
              Status: {registrationResult?.status}
            </Typography>

            <Typography
              sx={{
                fontSize: 11,
                color: C.muted,
                overflowWrap: 'anywhere',
              }}
            >
              Registration ID: {registrationResult?.organization_id}
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: 13,
              color: C.muted,
              textAlign: 'center',
              lineHeight: 1.8,
            }}
          >
            Your primary admin account will remain inactive
            until the Super Admin approves your organization.
          </Typography>

          <Button
            component={Link}
            to="/"
            fullWidth
            sx={{
              ...gradientButton,
              py: 1.3,
            }}
          >
            Back to Home
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Get started"
      title="Register Organization"
      description="Set up your office or apartment in three simple steps."
      maxWidth={650}
    >
      <Stepper
        activeStep={activeStep}
        alternativeLabel
        sx={{
          mb: 4,
          '& .MuiStepLabel-label': {
            color: `${C.muted} !important`,
            fontSize: { xs: 10, sm: 12 },
            mt: 1,
          },
          '& .MuiStepIcon-root': {
            color: '#3A3A40',
          },
          '& .MuiStepIcon-root.Mui-active': {
            color: C.amber,
          },
          '& .MuiStepIcon-root.Mui-completed': {
            color: C.yellow,
          },
          '& .MuiStepConnector-line': {
            borderColor: C.border,
          },
        }}
      >
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Box
        component="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleNext();
        }}
      >
        {/* STEP 1: ORGANIZATION TYPE */}
        {activeStep === 0 && (
          <Stack spacing={2.5}>
            <Typography
              sx={{
                fontSize: 17,
                fontWeight: 700,
              }}
            >
              Choose your organization type
            </Typography>

            <Typography
              sx={{
                fontSize: 13,
                color: C.muted,
              }}
            >
              Select the type of space you want to manage.
            </Typography>

            <Grid container spacing={2}>
              {[
                {
                  type: 'office',
                  title: 'Office',
                  description: 'Workplaces and businesses',
                  icon: BusinessOutlinedIcon,
                  image: '/images/office-smart-campus.jpg',
                },
                {
                  type: 'apartment',
                  title: 'Apartment',
                  description: 'Residential communities',
                  icon: ApartmentOutlinedIcon,
                  image: '/images/apartment-smart-community.jpg',
                },
              ].map((item) => {
                const Icon = item.icon;
                const selected =
                  form.organizationType === item.type;

                return (
                  <Grid
                    key={item.type}
                    size={{ xs: 12, sm: 6 }}
                  >
                    <Box
                      component="button"
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        update('organizationType', item.type)
                      }
                      aria-pressed={selected}
                      sx={{
                        width: '100%',
                        minHeight: 210,
                        p: 0,
                        overflow: 'hidden',
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: C.text,
                        bgcolor: selected
                          ? 'rgba(255,226,89,0.08)'
                          : '#141417',
                        border: `1px solid ${
                          selected ? C.amber : C.border
                        }`,
                        borderRadius: '14px',
                        boxShadow: selected
                          ? '0 0 0 1px rgba(255,154,50,0.4), 0 12px 28px rgba(0,0,0,0.4)'
                          : 'none',
                        transition:
                          'border-color .25s ease, background .25s ease, box-shadow .25s ease',
                        '&:hover': {
                          borderColor: C.yellow,
                        },
                      }}
                    >
                      <Box
                        sx={{
                          position: 'relative',
                          height: 92,
                          overflow: 'hidden',
                          borderBottom: `1px solid ${C.border}`,
                        }}
                      >
                        <Box
                          component="img"
                          src={item.image}
                          alt={item.title}
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            background:
                              'linear-gradient(180deg, rgba(13,13,15,0.15) 0%, rgba(20,20,23,0.9) 100%)',
                          }}
                        />
                      </Box>

                      <Box sx={{ p: 2.2 }}>
                        <Icon
                          sx={{
                            fontSize: 26,
                            color: selected
                              ? C.yellow
                              : C.muted,
                            mb: 1,
                          }}
                        />

                      <Typography
                        sx={{
                          fontSize: 16,
                          fontWeight: 700,
                        }}
                      >
                        {item.title}
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 12,
                          color: C.muted,
                          mt: 0.6,
                        }}
                      >
                        {item.description}
                      </Typography>
                      </Box>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          </Stack>
        )}

        {/* STEP 2: ORGANIZATION DETAILS */}
        {activeStep === 1 && (
          <Stack spacing={2.5}>
            <Typography
              sx={{
                fontSize: 17,
                fontWeight: 700,
              }}
            >
              {isOffice ? 'Office Details' : 'Apartment Details'}
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {input(
                  isOffice
                    ? 'Organization Name'
                    : 'Apartment Name',
                  'organizationName'
                )}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {input(
                  isOffice
                    ? 'Organization Email'
                    : 'Apartment Email',
                  'organizationEmail',
                  { type: 'email' }
                )}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {input('Contact Number', 'phone', {
                  type: 'tel',
                })}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {isOffice ? (
                  <TextField
                    select
                    fullWidth
                    required
                    disabled={loading}
                    size="small"
                    label="Industry"
                    name="officeIndustry"
                    value={form.officeIndustry}
                    onChange={handleChange}
                    sx={inputSx}
                  >
                    {[
                      'Information Technology',
                      'Finance',
                      'Healthcare',
                      'Manufacturing',
                      'Education',
                      'Other',
                    ].map((industry) => (
                      <MenuItem
                        key={industry}
                        value={industry}
                      >
                        {industry}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : (
                  input(
                    'Number of Blocks',
                    'apartmentBlocks',
                    { type: 'number' }
                  )
                )}
              </Grid>

              {isApartment && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  {input(
                    'Number of Flats',
                    'apartmentFlats',
                    { type: 'number' }
                  )}
                </Grid>
              )}

              <Grid size={12}>
                {input('Address', 'address', {
                  multiline: true,
                  rows: 2,
                })}
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                {input('City', 'city')}
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                {input('State', 'state')}
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                {input('Postal Code', 'postalCode')}
              </Grid>
            </Grid>
          </Stack>
        )}

        {/* STEP 3: PRIMARY ADMIN */}
        {activeStep === 2 && (
          <Stack spacing={2.5}>
            <Typography
              sx={{
                fontSize: 17,
                fontWeight: 700,
              }}
            >
              Primary Admin Details
            </Typography>

            <Typography
              sx={{
                color: C.muted,
                fontSize: 12,
                lineHeight: 1.7,
              }}
            >
              The primary admin will manage this organization
              after its registration is approved.
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {input('Full Name', 'adminName')}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {input(
                  'Email Address',
                  'adminEmail',
                  { type: 'email' }
                )}
              </Grid>

              <Grid size={12}>
                {input(
                  'Phone Number',
                  'adminPhone',
                  { type: 'tel' }
                )}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {input('Password', 'password', {
                  type: 'password',
                  autoComplete: 'new-password',
                })}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                {input(
                  'Confirm Password',
                  'confirmPassword',
                  {
                    type: 'password',
                    autoComplete: 'new-password',
                  }
                )}
              </Grid>
            </Grid>

            {/* REGISTRATION SUMMARY */}
            <Box
              sx={{
                p: 2,
                bgcolor: '#141417',
                border: `1px solid ${C.border}`,
                borderRadius: '10px',
              }}
            >
              <Typography
                sx={{
                  fontSize: 12,
                  color: C.muted,
                  mb: 1,
                }}
              >
                Registration Summary
              </Typography>

              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 650,
                }}
              >
                {form.organizationName}
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: C.muted,
                  mt: 0.5,
                }}
              >
                {isOffice ? 'Office' : 'Apartment'}
                {' · '}
                {form.city}
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: C.muted,
                  mt: 0.5,
                }}
              >
                Primary Admin: {form.adminName}
              </Typography>
            </Box>

            <FormControlLabel
              control={
                <Checkbox
                  checked={agreed}
                  disabled={loading}
                  onChange={(event) =>
                    setAgreed(event.target.checked)
                  }
                  sx={{
                    color: C.muted,
                    '&.Mui-checked': {
                      color: C.yellow,
                    },
                  }}
                />
              }
              label={
                <Typography
                  sx={{
                    fontSize: 12,
                    color: C.muted,
                    lineHeight: 1.6,
                  }}
                >
                  I confirm that the registration details
                  are accurate and I am authorized to
                  register this organization.
                </Typography>
              }
            />
          </Stack>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <Alert
            severity="error"
            sx={{ mt: 2.5 }}
            onClose={() => setError('')}
          >
            {error}
          </Alert>
        )}

        {/* NAVIGATION BUTTONS */}
        <Stack
          direction="row"
          justifyContent="space-between"
          spacing={2}
          sx={{ mt: 4 }}
        >
          <Button
            disabled={activeStep === 0 || loading}
            onClick={handleBack}
            startIcon={<ArrowBackRoundedIcon />}
            sx={{
              ...secondaryButtonSx,
              px: 2.5,
              '&.Mui-disabled': {
                color: '#77777F',
              },
            }}
          >
            Back
          </Button>

          <Button
            type="submit"
            disabled={loading}
            endIcon={
              loading ? null : activeStep === 2 ? (
                <CheckCircleOutlineRoundedIcon />
              ) : (
                <ArrowForwardRoundedIcon />
              )
            }
            sx={{
              ...gradientButton,
              px: 3,
              py: 1.25,
              fontSize: 13,
              '&.Mui-disabled': {
                opacity: 0.7,
              },
            }}
          >
            {loading ? (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
              >
                <CircularProgress
                  size={18}
                  sx={{ color: '#141417' }}
                />
                <span>Submitting...</span>
              </Stack>
            ) : activeStep === 2 ? (
              'Submit Registration'
            ) : (
              'Continue'
            )}
          </Button>
        </Stack>
      </Box>

      <Typography
        sx={{
          textAlign: 'center',
          color: C.muted,
          fontSize: 12,
          mt: 3,
        }}
      >
        Already an administrator?{' '}
        <Box
          component={Link}
          to="/admin/login"
          sx={{
            color: C.yellow,
            textDecoration: 'none',
            fontWeight: 650,
          }}
        >
          Admin Login
        </Box>
      </Typography>
    </AuthLayout>
  );
}
