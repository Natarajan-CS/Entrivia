
import { C } from './entriviaTheme';

export const inputSx = {
  '& .MuiOutlinedInput-root': {
    color: C.text,
    bgcolor: '#141417',
    borderRadius: '10px',
    fontSize: 13,
    '& fieldset': {
      borderColor: C.border,
    },
    '&:hover fieldset': {
      borderColor: 'rgba(255,226,89,0.4)',
    },
    '&.Mui-focused fieldset': {
      borderColor: C.amber,
      borderWidth: 1,
    },
  },
  '& .MuiInputLabel-root': {
    color: C.muted,
    fontSize: 13,
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: C.yellow,
  },
  '& .MuiFormHelperText-root': {
    color: C.muted,
  },
  '& .MuiSvgIcon-root': {
    color: C.muted,
  },
};

export const secondaryButtonSx = {
  color: C.text,
  textTransform: 'none',
  border: `1px solid ${C.border}`,
  borderRadius: '10px',
  fontSize: 13,
  '&:hover': {
    bgcolor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,226,89,0.3)',
  },
};
