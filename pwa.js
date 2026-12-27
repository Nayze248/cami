// Installation sur le téléphone et fonctionnement sans réseau.
(()=>{
  const btn=$('install'),help=$('installhelp');
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  // Demande au téléphone de ne pas effacer les parcours enregistrés quand la place manque.
  if(installed&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

  let ask=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;btn.hidden=false});
  addEventListener('appinstalled',()=>{ask=null;btn.hidden=true});
  // Sur iPhone et iPad, l'installation passe par le menu Partager : on affiche la marche à suivre.
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios&&!installed)btn.hidden=false;
  btn.onclick=async()=>{
    if(!ask){help.hidden=!help.hidden;return}
    const e=ask;ask=null;btn.hidden=true;
    await e.prompt();
  };

  const offline=()=>say('Pas de connexion : vos parcours et séances restent disponibles, mais pas le fond de carte ni les nouveaux tracés.');
  addEventListener('offline',offline);
  addEventListener('online',()=>say('Connexion rétablie.'));
  if(!navigator.onLine)offline();
})();
