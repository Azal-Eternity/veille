/* Chargé avant l'affichage pour éviter un éclair du mauvais thème.
   Seule source de vérité du thème et de la taille du texte (localStorage). */
(function () {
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
    racine.dataset.theme = theme === 'clair' || theme === 'sombre' ? theme : 'auto';
    racine.dataset.taille = lire('taille') || 'normale';
  };
  window.appliquerApparence();
})();
