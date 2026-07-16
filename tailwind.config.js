/** @type {import('tailwindcss').Config} */
const colorsData = require('./src/theme/colors.json');

module.exports = {
  // Specify paths to all files where tailwind classes are used
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class", // Enables class-based dark mode matching NativeWind v4
  theme: {
    extend: {
      colors: {
        // Light Mode Tokens
        primary: colorsData.light.primary,
        onPrimary: colorsData.light.onPrimary,
        primaryContainer: colorsData.light.primaryContainer,
        onPrimaryContainer: colorsData.light.onPrimaryContainer,

        secondary: colorsData.light.secondary,
        onSecondary: colorsData.light.onSecondary,
        secondaryContainer: colorsData.light.secondaryContainer,
        onSecondaryContainer: colorsData.light.onSecondaryContainer,

        tertiary: colorsData.light.tertiary,
        onTertiary: colorsData.light.onTertiary,
        tertiaryContainer: colorsData.light.tertiaryContainer,
        onTertiaryContainer: colorsData.light.onTertiaryContainer,

        background: colorsData.light.background,
        onBackground: colorsData.light.onBackground,

        surface: colorsData.light.surface,
        onSurface: colorsData.light.onSurface,
        surfaceVariant: colorsData.light.surfaceVariant,
        onSurfaceVariant: colorsData.light.onSurfaceVariant,

        outline: colorsData.light.outline,
        outlineVariant: colorsData.light.outlineVariant,

        error: colorsData.light.error,
        onError: colorsData.light.onError,
        errorContainer: colorsData.light.errorContainer,
        onErrorContainer: colorsData.light.onErrorContainer,

        pinnedBorder: colorsData.light.pinnedBorder,
        favorite: colorsData.light.favorite,

        // Dark Mode Override Tokens (prefixed with -dark for custom uses)
        'primary-dark': colorsData.dark.primary,
        'onPrimary-dark': colorsData.dark.onPrimary,
        'primaryContainer-dark': colorsData.dark.primaryContainer,
        'onPrimaryContainer-dark': colorsData.dark.onPrimaryContainer,
        
        'secondary-dark': colorsData.dark.secondary,
        'onSecondary-dark': colorsData.dark.onSecondary,
        'secondaryContainer-dark': colorsData.dark.secondaryContainer,
        'onSecondaryContainer-dark': colorsData.dark.onSecondaryContainer,
        
        'tertiary-dark': colorsData.dark.tertiary,
        'onTertiary-dark': colorsData.dark.onTertiary,
        'tertiaryContainer-dark': colorsData.dark.tertiaryContainer,
        'onTertiaryContainer-dark': colorsData.dark.onTertiaryContainer,
        
        'background-dark': colorsData.dark.background,
        'onBackground-dark': colorsData.dark.onBackground,
        
        'surface-dark': colorsData.dark.surface,
        'onSurface-dark': colorsData.dark.onSurface,
        'surfaceVariant-dark': colorsData.dark.surfaceVariant,
        'onSurfaceVariant-dark': colorsData.dark.onSurfaceVariant,
        
        'outline-dark': colorsData.dark.outline,
        'outlineVariant-dark': colorsData.dark.outlineVariant,
        
        'error-dark': colorsData.dark.error,
        'onError-dark': colorsData.dark.onError,
        'errorContainer-dark': colorsData.dark.errorContainer,
        'onErrorContainer-dark': colorsData.dark.onErrorContainer,
        
        'pinnedBorder-dark': colorsData.dark.pinnedBorder,
        'favorite-dark': colorsData.dark.favorite,
      },
      fontFamily: {
        sans: ['Poppins-Regular'],
        poppins: ['Poppins-Regular'],
        'poppins-light': ['Poppins-Light'],
        'poppins-medium': ['Poppins-Medium'],
        'poppins-semibold': ['Poppins-SemiBold'],
        'poppins-bold': ['Poppins-Bold'],
      },
    },
  },
  plugins: [],
};
