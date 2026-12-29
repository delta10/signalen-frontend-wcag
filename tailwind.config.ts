import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--custom-font)'],
      },
      boxShadow: {
        right: '4px 0 10px -2px rgba(0, 0, 0, 0.1)',
        bottom: '0 4px 10px -2px rgba(0, 0, 0, 0.1)',
        top: '0 -4px 10px -2px rgba(0, 0, 0, 0.1)',
      },
      textColor: {
        document: 'var(--basis-color-default-color-document)',
        subtle: 'var(--basis-color-default-color-subtle)',
        primary: 'var(--basis-color-action-1-color-default)',
      },
      backgroundColor: {
        base: 'var(--basis-color-default-bg-default)',
        document: 'var(--basis-color-default-bg-document)',
        hover: 'var(--basis-color-default-bg-hover)',
        primary: 'var(--basis-color-action-1-color-default)',
      },
      borderColor: {
        subtle: 'var(--basis-color-default-border-subtle)',
      },
    },
  },
  plugins: [],
}

export default config
