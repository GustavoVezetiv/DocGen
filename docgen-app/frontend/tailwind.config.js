const cor = (nome) => `rgb(var(--${nome}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Bricolage Grotesque', 'system-ui', 'sans-serif'],
      },
      colors: {
        fundo: cor('fundo'),
        bloco: cor('bloco'),
        mesa: cor('mesa'),
        tinta: cor('tinta'),
        suave: cor('suave'),
        violeta: cor('violeta'),
        'violeta-forte': cor('violeta-forte'),
        bom: cor('bom'),
        atraso: cor('atraso'),
      },
    },
  },
  plugins: [],
}
