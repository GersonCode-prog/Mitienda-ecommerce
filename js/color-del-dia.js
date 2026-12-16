/* Pinta el sitio con los colores de la prenda más nueva.
   Va en el <head> para que la página no cambie de color al cargar. */
(function () {
    var hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala' }).format(new Date());
    var ultima = PRENDAS.filter(function (p) { return p.fecha <= hoy; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; })[0];
    var c = Dibujo.PAREDES[ultima && ultima.pared] || Dibujo.PAREDES.cielo;
    document.documentElement.style.setProperty('--pared', c.pared);
    document.documentElement.style.setProperty('--zocalo', c.zocalo);
})();
