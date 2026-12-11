/* Chargé avant l'affichage pour éviter un éclair du mauvais thème.
   Seule source de vérité du thème et de la taille du texte (localStorage). */
(function () {
  var FONDS = { clair: '#F7F5F0', sombre: '#0E0E0E' };
  function lire(cle) {
    try {
      return localStorage.getItem(cle) || '';
    } catch {
      return '';
    }
  }
  window.appliquerApparence = function () {
    var theme = lire('theme');
    var racine = document.documentElement;
    racine.dataset.theme = FONDS[theme] ? theme : 'auto';
    racine.dataset.taille = lire('taille') || 'normale';
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      var naturel = m.media.indexOf('dark') > -1 ? 'sombre' : 'clair';
      m.content = FONDS[theme] || FONDS[naturel];
    });
  };
  window.appliquerApparence();
})();
