export const colors = {
  brand: {
    cream: '#F5F0E6',
    ink: '#171717',
    cobalt: '#243BC5',
    mustard: '#E5B94B',
    vermilion: '#D94A38',
    stone: '#E5DFD2',
  },

  background: {
    primary: '#F5F0E6',
    secondary: '#E5DFD2',
    surface: '#FAF7EF',
  },

  text: {
    primary: '#171717',
    secondary: '#53534D',
    muted: '#77776F',
    inverse: '#FFFFFF',
  },

  interactive: {
    primary: '#243BC5',
    primaryPressed: '#1C2FA5',
    primarySubtle: '#E0E4F7',
    disabled: '#D8D3C8',
  },

  border: {
    default: '#D8D3C8',
    active: '#243BC5',
  },

  feedback: {
    success: '#287A50',
    error: '#B53629',
  },

  neural: {
    dormant: '#C8C2B6',
    active: '#FA6394',
    pulse: '#FF3B7F',
    halo: 'rgba(250, 99, 148, 0.22)',
    subtle: '#FDE8F0',
  },
} as const;

export type Colors = typeof colors;
