/*
  TYPE III : section « échelle de Kardachev ».
  En faisant défiler la page, l'image reste en place : la Terre (type I), le Soleil (type II) puis une galaxie (type III)
  se succèdent en fondu, avec un lent zoom, et la ligne du type correspondant s'allume.
  Photos : NASA/Apollo 17 (Terre), NASA/SDO (Soleil), NASA et ESA/Hubble (galaxie du Tourbillon, M51), domaine public.
*/
(() => {
  const sec = document.getElementById('kardachev');
  if (!sec) return;
  const lignes = [...sec.querySelectorAll('.kv-types li')];
  const astres = [...sec.querySelectorAll('.kv-a')];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  let attente = false;
  const maj = () => {
    attente = false;
    const r = sec.getBoundingClientRect(), course = r.height - innerHeight;
    const p = course > 0 ? Math.min(Math.max(-r.top / course, 0), 1) : 0;
    // Fondus successifs, sans surimpression : un astre s'efface dans le noir avant que le suivant n'apparaisse.
    const w = [1 - s(.25, .32, p), s(.33, .40, p) * (1 - s(.59, .66, p)), s(.67, .74, p)];
    const actif = p < .325 ? 0 : p < .665 ? 1 : 2;
    if (sec.classList.contains('kv-en3d')) return; // la version 3D gère tout
    lignes.forEach((l, i) => l.classList.toggle('actif', i === actif));
    astres.forEach((im, i) => {
      // Chaque astre grossit doucement pendant qu'il est à l'écran ; la galaxie tourne très légèrement.
      const centre = [.13, .5, .87][i], ech = calme ? 1 : 1 + (p - centre) * .22;
      im.style.opacity = w[i].toFixed(3);
      im.style.setProperty('--s', ech.toFixed(4));
      im.style.setProperty('--r', calme || i !== 2 ? '0deg' : ((p - centre) * 8).toFixed(2) + 'deg');
    });
  };
  const demande = () => { if (!attente) { attente = true; requestAnimationFrame(maj); } };
  addEventListener('scroll', demande, { passive: true });
  addEventListener('resize', demande);
  sec.classList.add('kv-anime');
  maj();
  window.TYPEIII_KV_ALLER = p => { const r = sec.getBoundingClientRect(); scrollTo(0, scrollY + r.top + (r.height - innerHeight) * p); maj(); };
})();
