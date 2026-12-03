// Visit counter (GoatCounter, no cookie), same method as lebattoir.ch and ateliernaho.ch.
// GC_CODE empty = no counting, no call. It only counts page views: the tip log never leaves the phone.
// The CSP of each page allows servertipcalc.goatcounter.com (the script itself is served from this site); change both if the code changes.
(function(){
  var GC_CODE='servertipcalc';
  if(!GC_CODE || !/(^|\.)servertipcalc\.com$/.test(location.hostname)) return;
  var g=document.createElement('script'); g.async=true; g.src='/gc-count.js?v=1'; // copie relue de gc.zgo.at/count.js (ISC), hebergee ici : elle ne change pas sans relecture
  g.setAttribute('data-goatcounter','https://'+GC_CODE+'.goatcounter.com/count'); document.head.appendChild(g);
  var f=document.querySelector('footer');
  if(f) f.appendChild(document.createTextNode(' We count visits with GoatCounter, an outside service that sets no cookie: it receives your IP address, the page you open, the page you came from and your screen size. It never sees your shifts or tips.'));
})();
