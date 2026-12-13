
export const C = {
  background: '#0D0D0F',
  surface: '#1A1A1E',
  surfaceHover: '#222226',
  border: 'rgba(255,255,255,0.09)',
  text: '#FFFFFF',
  muted: '#B5B5BC',
  yellow: '#FFE259',
  amber: '#FF9A32',
  orange: '#FF6A00',
  gradient: 'linear-gradient(110deg, #FFE259 0%, #FF9A32 50%, #FF6A00 100%)',
  gradientSoft: 'linear-gradient(130deg, rgba(255,226,89,0.12), rgba(255,106,0,0.05))',
};

export const gradientText = {
  background: C.gradient,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
};

export const gradientButton = {
  background: C.gradient,
  color: '#151515',
  fontWeight: 700,
  textTransform: 'none',
  borderRadius: '10px',
  boxShadow: 'none',
  '&:hover': {
    boxShadow: '0 8px 24px rgba(255,154,50,0.2)',
    transform: 'translateY(-2px)',
  },
  transition: 'transform .25s ease, box-shadow .25s ease',
};
