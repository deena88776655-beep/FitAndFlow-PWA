export const palettes = {
  light: { background: '#F3EFF9', surface: '#FFFFFF', text: '#30273D', muted: '#796F84', primary: '#A58ADC', blush: '#E9A9C2', mint: '#C5EBC9', lilac: '#F3D9FA' },
  dark: { background: '#1E1925', surface: '#2B2434', text: '#F7F3FA', muted: '#B7AFC1', primary: '#A58ADC', blush: '#E9A9C2', mint: '#C5EBC9', lilac: '#49364F' },
} as const;
export type ThemeName = keyof typeof palettes;
