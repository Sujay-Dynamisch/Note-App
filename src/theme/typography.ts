/**
 * JotJoy Typography System
 * 
 * Defines cross-platform font sizes, weights, and letter spacing tokens.
 * Uses system fonts (San Francisco on iOS, Roboto on Android) as standard baseline.
 */


export const typography = {
  fonts: {
    // Cross-platform font families mapping to Poppins Google Fonts
    regular: 'Poppins-Regular',
    medium: 'Poppins-Medium',
    bold: 'Poppins-Bold',
    light: 'Poppins-Light',
  },
  
  sizes: {
    xs: 12,    // Caption, small labels
    sm: 14,    // Body small, secondary description
    md: 16,    // Body regular, notes content, list items
    lg: 18,    // Title small, cards title
    xl: 20,    // Title medium, screen sub-headers
    xxl: 24,   // Title large, screen main headers
    xxxl: 32,  // Large displays, statistics numbers
  },
  
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 26,
    xl: 28,
    xxl: 32,
    xxxl: 40,
  },

  weights: {
    light: '300',
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
  } as const,
};

export type Typography = typeof typography;
