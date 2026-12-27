// Installation sur le téléphone et fonctionnement sans réseau.
(()=>{
  const btn=$('install');
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  // Demande au téléphone de ne pas effacer les parcours enregistrés quand la place manque.
  if(installed&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

  let ask=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;btn.hidden=false});
  addEventListener('appinstalled',()=>{ask=null;btn.hidden=true});
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  // Sur téléphone et tablette, le bouton reste visible : sans installation directe, il ouvre la page d'aide.
  if(!installed&&(ios||/Android/.test(navigator.userAgent)))btn.hidden=false;
  btn.onclick=async()=>{
    if(!ask){location.href='installation.html#'+(ios?'apple':'android');return}
    const e=ask;ask=null;btn.hidden=true;
    await e.prompt();
  };

  const offline=()=>say('Pas de connexion : vos parcours et séances restent disponibles, mais pas le fond de carte ni les nouveaux tracés.');
  addEventListener('offline',offline);
  addEventListener('online',()=>say('Connexion rétablie.'));
  if(!navigator.onLine)offline();
})();
