/* Thèmes du monde Mushaf : couleurs claires et sombres. Décors dans themes.css. Fichier écrit par themes_mushaf.py. */
(() => {
  const EN = document.documentElement.lang === 'en';
  Object.assign(window.Themes.THEMES, {
    mushaf: { monde: 'mushaf', label: EN ? "Mushaf" : "Mushaf", sub: EN ? "Plain green, the original theme" : "Vert sobre, le thème d’origine", glyph: 'مصحف',
      light: {"--bg": "#e2e8df", "--paper": "#f7f8f2", "--paper2": "#eaefe5", "--ink": "#1c2620", "--muted": "#5f6b61", "--line": "#c8d2c5", "--greek": "#174a38", "--accent": "#1f6b50", "--deco": "#1f6b50", "--deco2": "#b98a2e"},
      dark: {"--bg": "#0f1a17", "--paper": "#162420", "--paper2": "#1e302a", "--ink": "#ece8d8", "--muted": "#9dad9f", "--line": "#2d443b", "--greek": "#e6c988", "--accent": "#58ab87", "--deco": "#58ab87", "--deco2": "#e0b45a"} },
    hijaz: { monde: 'mushaf', label: EN ? "Hijaz" : "Hijaz", sub: EN ? "Sand, black and gold, palm trees" : "Sable, noir et or, palmiers", glyph: 'مصحف', deco: 'hijaz',
      light: {"--bg": "#e9dcc3", "--paper": "#fbf5e8", "--paper2": "#f2e7d1", "--ink": "#221a10", "--muted": "#6d5d45", "--line": "#d8c7a4", "--greek": "#5a3d0c", "--accent": "#85590d", "--deco": "#3a2c17", "--deco2": "#c79a3a"},
      dark: {"--bg": "#120e09", "--paper": "#1c1710", "--paper2": "#282116", "--ink": "#f3e8cf", "--muted": "#b3a284", "--line": "#443822", "--greek": "#e9c46a", "--accent": "#d3a245", "--deco": "#8a6c33", "--deco2": "#dcae4b"} },
    levant: { monde: 'mushaf', label: EN ? "Levant" : "Levant", sub: EN ? "Pale stone, olive tree and vine" : "Pierre claire, olivier et vigne", glyph: 'مصحف', deco: 'levant',
      light: {"--bg": "#e4e2d0", "--paper": "#faf8ec", "--paper2": "#efecd9", "--ink": "#23261a", "--muted": "#62634e", "--line": "#cfccb0", "--greek": "#4a5a1c", "--accent": "#7a3b22", "--deco": "#5d6b2a", "--deco2": "#b98a2e"},
      dark: {"--bg": "#13160d", "--paper": "#1d2115", "--paper2": "#282d1d", "--ink": "#eeecd8", "--muted": "#a7a98d", "--line": "#3c4229", "--greek": "#c9d07c", "--accent": "#dd9166", "--deco": "#8f9d4a", "--deco2": "#d9ab4c"} },
    maghreb: { monde: 'mushaf', label: EN ? "Maghreb" : "Maghreb", sub: EN ? "Zellige tiles, green and terracotta" : "Zelliges, vert et terre cuite", glyph: 'مصحف', deco: 'maghreb',
      light: {"--bg": "#dfeae4", "--paper": "#fbfdf9", "--paper2": "#e9f2ec", "--ink": "#14282a", "--muted": "#526667", "--line": "#bfd3ca", "--greek": "#0b5f6e", "--accent": "#a8481f", "--deco": "#0f6f5f", "--deco2": "#c8672c"},
      dark: {"--bg": "#0b1c1c", "--paper": "#112828", "--paper2": "#183636", "--ink": "#eef4e8", "--muted": "#9bb3ab", "--line": "#26494a", "--greek": "#7fd6c4", "--accent": "#e58b52", "--deco": "#1f9482", "--deco2": "#e0935a"} },
    persan: { monde: 'mushaf', label: EN ? "Persian" : "Persan", sub: EN ? "Turquoise, lapis and saffron" : "Turquoise, lapis et safran", glyph: 'مصحف', deco: 'persan',
      light: {"--bg": "#dcecef", "--paper": "#fafdfc", "--paper2": "#e6f2f3", "--ink": "#10243c", "--muted": "#4f677a", "--line": "#b9d5da", "--greek": "#1a3f8a", "--accent": "#0b6f80", "--deco": "#137f92", "--deco2": "#c99a1f"},
      dark: {"--bg": "#081a2e", "--paper": "#0d2440", "--paper2": "#143154", "--ink": "#f0f3e6", "--muted": "#9db4c6", "--line": "#234a6e", "--greek": "#6fd8de", "--accent": "#e2b44a", "--deco": "#1aa0ad", "--deco2": "#e0b445"} },
    indopak: { monde: 'mushaf', label: EN ? "IndoPak" : "IndoPak", sub: EN ? "Red sandstone, marble and lotus" : "Grès rouge, marbre et lotus", glyph: 'مصحف', deco: 'indopak',
      light: {"--bg": "#f0dfd3", "--paper": "#fefaf4", "--paper2": "#f7eade", "--ink": "#2d1713", "--muted": "#7a5a4e", "--line": "#e2c7b5", "--greek": "#0f6147", "--accent": "#a33a2a", "--deco": "#a8442f", "--deco2": "#1d7d5c"},
      dark: {"--bg": "#1e0f0d", "--paper": "#2b1714", "--paper2": "#38201b", "--ink": "#f8ebdc", "--muted": "#c0a092", "--line": "#523029", "--greek": "#86d3ac", "--accent": "#ee8f72", "--deco": "#c55f45", "--deco2": "#4bb08a"} },
    indonesien: { monde: 'mushaf', label: EN ? "Indonesian" : "Indonésien", sub: EN ? "Batik, indigo and clouds" : "Batik, indigo et nuages", glyph: 'مصحف', deco: 'indonesien',
      light: {"--bg": "#e6dcc9", "--paper": "#fbf6ea", "--paper2": "#f0e6d2", "--ink": "#221b2e", "--muted": "#685d56", "--line": "#d3c3a6", "--greek": "#28407f", "--accent": "#7d4a1b", "--deco": "#2b437f", "--deco2": "#a3642a"},
      dark: {"--bg": "#0f1226", "--paper": "#171b35", "--paper2": "#20264a", "--ink": "#f2e9d6", "--muted": "#a9a8bb", "--line": "#303861", "--greek": "#e5bd80", "--accent": "#dd9d58", "--deco": "#5069b5", "--deco2": "#c98748"} },
    turque: { monde: 'mushaf', label: EN ? "Turkish" : "Turque", sub: EN ? "Iznik tiles and tulips" : "Faïence d’Iznik et tulipes", glyph: 'مصحف', deco: 'turque',
      light: {"--bg": "#e2ebf5", "--paper": "#fdfefe", "--paper2": "#ebf2f9", "--ink": "#12233f", "--muted": "#536587", "--line": "#c0d1e6", "--greek": "#1c4aa0", "--accent": "#b93226", "--deco": "#1c51a8", "--deco2": "#c8382b"},
      dark: {"--bg": "#0a1730", "--paper": "#102142", "--paper2": "#172c56", "--ink": "#f3f6fb", "--muted": "#9eb1d0", "--line": "#26437a", "--greek": "#7fc8e8", "--accent": "#f08a78", "--deco": "#2f6bd0", "--deco2": "#e4604f"} },
  });
})();
