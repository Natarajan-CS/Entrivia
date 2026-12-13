
import React from 'react';
import ReactDOM from 'react-dom/client';

import {
  ThemeProvider,
  createTheme,
  CssBaseline,
} from '@mui/material';

import App from './App.jsx';
import './index.css';
import './App.css';

const theme = createTheme({
  palette: {
    mode: 'dark',

    primary: {
      main: '#06B6D4',
      light: '#67E8F9',
      dark: '#0891B2',
      contrastText: '#071525',
    },

    secondary: {
      main: '#38BDF8',
      contrastText: '#071525',
    },

    background: {
      default: '#071525',
      paper: '#10243A',
    },

    text: {
      primary: '#F8FAFC',
      secondary: '#94B8CA',
    },

    divider: 'rgba(103, 232, 249, 0.18)',

    success: {
      main: '#34D399',
    },

    error: {
      main: '#FB7185',
    },

    warning: {
      main: '#FBBF24',
    },

    info: {
      main: '#38BDF8',
    },
  },

  typography: {
    fontFamily: '"Inter", sans-serif',

    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    h3: { fontWeight: 800 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },

    button: {
      fontWeight: 700,
      textTransform: 'none',
    },
  },

  shape: {
    borderRadius: 14,
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          margin: 0,
          backgroundColor: '#071525',
          color: '#F8FAFC',
        },
      },
    },

    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: '#10243A',
          backgroundImage: 'none',
          color: '#F8FAFC',
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#10243A',
          backgroundImage: 'none',
          border: '1px solid rgba(103, 232, 249, 0.18)',
          borderRadius: 18,
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',

          '&:hover': {
            boxShadow: '0 12px 35px rgba(6, 182, 212, 0.12)',
          },
        },
      },
    },

    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          fontWeight: 700,
          padding: '10px 22px',
          transition: 'all 0.25s ease',
        },

        containedPrimary: {
          color: '#071525',
          backgroundColor: '#06B6D4',
          boxShadow: '0 6px 20px rgba(6, 182, 212, 0.2)',

          '&:hover': {
            backgroundColor: '#22D3EE',
            boxShadow: '0 8px 26px rgba(6, 182, 212, 0.3)',
          },
        },

        outlinedPrimary: {
          borderColor: 'rgba(103, 232, 249, 0.5)',
          color: '#67E8F9',

          '&:hover': {
            backgroundColor: 'rgba(6, 182, 212, 0.1)',
            borderColor: '#67E8F9',
          },
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
        fullWidth: true,
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#163047',
          color: '#F8FAFC',
          borderRadius: 12,

          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(103, 232, 249, 0.25)',
          },

          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#67E8F9',
          },

          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#06B6D4',
            borderWidth: 2,
          },

          '& input::placeholder, & textarea::placeholder': {
            color: '#94B8CA',
            opacity: 0.8,
          },
        },
      },
    },

    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: '#94B8CA',

          '&.Mui-focused': {
            color: '#67E8F9',
          },
        },
      },
    },

    MuiFormHelperText: {
      styleOverrides: {
        root: {
          color: '#94B8CA',
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          color: '#67E8F9',

          '&:hover': {
            backgroundColor: 'rgba(6, 182, 212, 0.12)',
          },
        },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(103, 232, 249, 0.18)',
        },
      },
    },

    MuiToggleButton: {
      styleOverrides: {
        root: {
          color: '#94B8CA',
          borderColor: 'rgba(103, 232, 249, 0.25)',
          textTransform: 'none',

          '&.Mui-selected': {
            color: '#67E8F9',
            backgroundColor: 'rgba(6, 182, 212, 0.2)',
            borderColor: '#06B6D4',
          },

          '&.Mui-selected:hover': {
            backgroundColor: 'rgba(6, 182, 212, 0.3)',
          },
        },
      },
    },

    MuiStepIcon: {
      styleOverrides: {
        root: {
          color: '#35566C',

          '&.Mui-active': {
            color: '#06B6D4',
          },

          '&.Mui-completed': {
            color: '#67E8F9',
          },
        },
      },
    },

    MuiStepLabel: {
      styleOverrides: {
        label: {
          color: '#94B8CA',

          '&.Mui-active': {
            color: '#F8FAFC',
          },

          '&.Mui-completed': {
            color: '#67E8F9',
          },
        },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },

    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: '#06B6D4',

          '&.Mui-checked': {
            color: '#67E8F9',
          },
        },
      },
    },

    MuiLink: {
      styleOverrides: {
        root: {
          color: '#67E8F9',

          '&:hover': {
            color: '#A5F3FC',
          },
        },
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
