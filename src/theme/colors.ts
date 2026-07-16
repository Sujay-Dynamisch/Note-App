import colorsData from './colors.json';

export const lightColors = colorsData.light;
export const darkColors = colorsData.dark;

export type ThemeColors = typeof lightColors;
