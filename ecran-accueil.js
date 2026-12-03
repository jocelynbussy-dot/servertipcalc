/* Bouton « Ajouter a l'ecran d'accueil », commun a tous les sites outils (03.12.2026).
   Aucun nom de site ici (R22) : le nom vient de <meta name="apple-mobile-web-app-title">, la langue de <html lang>.
   Pose par commun/appli.py, appele par le deploy.py de chaque site. Mode d'emploi : commun/REPRISE.md.
   - Android, Chrome, Edge, Samsung : invite native (beforeinstallprompt) des qu'elle est prete, sinon la marche a suivre.
   - iPhone, iPad : petite fenetre « Partager, puis Sur l'ecran d'accueil ».
   - Navigateur integre (Instagram, Facebook, TikTok...) : d'abord ouvrir la page dans le navigateur.
   - Cache si l'appli est deja ouverte depuis l'ecran d'accueil, ou installee depuis ce navigateur. */
(function () {
  "use strict";
  var T = {
    en: {
      btn: "Add to Home Screen", btnDesk: "Install app",
      title: "Put {n} on your Home Screen",
      lead: "It opens in its own window, like an app, with its own icon. Free, no app store needed.",
      ios: ["Tap the Share button {share} (at the bottom or top of the screen, or inside the ••• menu).",
            "Scroll down and tap “Add to Home Screen”.",
            "Tap “Add”. The {n} icon is now on your Home Screen."],
      android: ["Open the browser menu ({dots} or ≡, at the top or bottom of the screen).",
                "Tap “Add to Home screen” or “Install app”.",
                "Confirm. The {n} icon is now on your Home Screen."],
      inapp: ["This page is open inside another app, which cannot add icons.",
              "Open the menu of that app (often ••• or ⋮) and choose “Open in browser” (Safari or Chrome).",
              "Then tap “Add to Home Screen” again."],
      close: "Got it"
    },
    fr: {
      btn: "Ajouter à l’écran d’accueil", btnDesk: "Installer l’appli",
      title: "Mettre {n} sur votre écran d’accueil",
      lead: "Elle s’ouvre dans sa propre fenêtre, comme une appli, avec son icône. Gratuit, rien à télécharger dans un store.",
      ios: ["Touchez le bouton Partager {share} (en bas ou en haut de l’écran, ou dans le menu •••).",
            "Faites défiler et touchez « Sur l’écran d’accueil ».",
            "Touchez « Ajouter ». L’icône {n} est maintenant sur votre écran d’accueil."],
      android: ["Ouvrez le menu du navigateur ({dots} ou ≡, en haut ou en bas de l’écran).",
                "Touchez « Ajouter à l’écran d’accueil » ou « Installer l’application ».",
                "Confirmez. L’icône {n} est maintenant sur votre écran d’accueil."],
      inapp: ["Cette page est ouverte dans une autre appli, qui ne sait pas ajouter d’icône.",
              "Ouvrez le menu de cette appli (souvent ••• ou ⋮) et choisissez « Ouvrir dans le navigateur » (Safari ou Chrome).",
              "Puis touchez à nouveau « Ajouter à l’écran d’accueil »."],
      close: "Compris"
    },
    de: {
      btn: "Zum Home-Bildschirm", btnDesk: "App installieren",
      title: "{n} auf den Home-Bildschirm legen",
      lead: "Die Seite öffnet sich wie eine App in einem eigenen Fenster, mit eigenem Symbol. Kostenlos, ohne App Store.",
      ios: ["Tippen Sie auf Teilen {share} (unten oder oben am Bildschirm, oder im Menü •••).",
            "Scrollen Sie nach unten und tippen Sie auf „Zum Home-Bildschirm“.",
            "Tippen Sie auf „Hinzufügen“. Das Symbol von {n} ist jetzt auf Ihrem Home-Bildschirm."],
      android: ["Öffnen Sie das Browsermenü ({dots} oder ≡, oben oder unten am Bildschirm).",
                "Tippen Sie auf „Zum Startbildschirm hinzufügen“ oder „App installieren“.",
                "Bestätigen Sie. Das Symbol von {n} ist jetzt auf Ihrem Home-Bildschirm."],
      inapp: ["Diese Seite ist in einer anderen App geöffnet, die keine Symbole hinzufügen kann.",
              "Öffnen Sie das Menü dieser App (oft ••• oder ⋮) und wählen Sie „Im Browser öffnen“ (Safari oder Chrome).",
              "Tippen Sie dann erneut auf „Zum Home-Bildschirm“."],
      close: "Verstanden"
    },
    it: {
      btn: "Aggiungi alla schermata Home", btnDesk: "Installa l’app",
      title: "Metti {n} nella schermata Home",
      lead: "Si apre in una finestra sua, come un’app, con la sua icona. Gratis, niente da scaricare da uno store.",
      ios: ["Tocca il pulsante Condividi {share} (in basso o in alto sullo schermo, oppure nel menu •••).",
            "Scorri e tocca «Aggiungi alla schermata Home».",
            "Tocca «Aggiungi». L’icona di {n} è ora nella schermata Home."],
      android: ["Apri il menu del browser ({dots} o ≡, in alto o in basso sullo schermo).",
                "Tocca «Aggiungi a schermata Home» o «Installa app».",
                "Conferma. L’icona di {n} è ora nella schermata Home."],
      inapp: ["Questa pagina è aperta dentro un’altra app, che non può aggiungere icone.",
              "Apri il menu di quell’app (spesso ••• o ⋮) e scegli «Apri nel browser» (Safari o Chrome).",
              "Poi tocca di nuovo «Aggiungi alla schermata Home»."],
      close: "Ho capito"
    },
    es: {
      btn: "Añadir a pantalla de inicio", btnDesk: "Instalar la app",
      title: "Pon {n} en tu pantalla de inicio",
      lead: "Se abre en su propia ventana, como una app, con su propio icono. Gratis, sin descargar nada de una tienda.",
      ios: ["Toca el botón Compartir {share} (abajo o arriba de la pantalla, o dentro del menú •••).",
            "Desliza y toca «Añadir a pantalla de inicio».",
            "Toca «Añadir». El icono de {n} ya está en tu pantalla de inicio."],
      android: ["Abre el menú del navegador ({dots} o ≡, arriba o abajo de la pantalla).",
                "Toca «Añadir a pantalla de inicio» o «Instalar aplicación».",
                "Confirma. El icono de {n} ya está en tu pantalla de inicio."],
      inapp: ["Esta página está abierta dentro de otra app, que no puede añadir iconos.",
              "Abre el menú de esa app (a menudo ••• o ⋮) y elige «Abrir en el navegador» (Safari o Chrome).",
              "Luego toca otra vez «Añadir a pantalla de inicio»."],
      close: "Entendido"
    }
  };
  var KEY = "a2hs.installed";
  var d = document, w = window, nav = navigator, ua = nav.userAgent || "";
  var lang = (d.documentElement.lang || "en").slice(0, 2).toLowerCase();
  var t = T[lang] || T.en;
  var metaName = d.querySelector('meta[name="apple-mobile-web-app-title"]');
  var name = (metaName && metaName.content) || d.title;

  function standalone() {
    return (w.matchMedia && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches)) || nav.standalone === true;
  }
  function stored() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

  var ios = /iPhone|iPad|iPod/.test(ua) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp|Pinterest|GSA\/|Twitter|Discord|; wv\)/.test(ua);
  var touch = (w.matchMedia && matchMedia("(pointer: coarse)").matches) || ios || android;
  var deferred = null, btn = null;

  if (standalone() || stored()) return;

  var SVGNS = "http://www.w3.org/2000/svg";
  function icon(kind) {
    var s = d.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "a2hs-ico");
    var p = d.createElementNS(SVGNS, "path");
    if (kind === "share") {
      p.setAttribute("d", "M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1");
      p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "2");
      p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    } else if (kind === "dots") {
      p.setAttribute("d", "M12 5.5a1.6 1.6 0 1 0 0 .01M12 12a1.6 1.6 0 1 0 0 .01M12 18.5a1.6 1.6 0 1 0 0 .01");
      p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "3.2"); p.setAttribute("stroke-linecap", "round");
    } else { /* plus dans un carre arrondi : le bouton */
      p.setAttribute("d", "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8");
      p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "2"); p.setAttribute("stroke-linecap", "round");
    }
    s.appendChild(p); return s;
  }
  /* texte avec {n}, {share}, {dots} remplaces, sans innerHTML */
  function fill(el, str) {
    str.split(/(\{n\}|\{share\}|\{dots\})/).forEach(function (part) {
      if (part === "{n}") el.appendChild(d.createTextNode(name));
      else if (part === "{share}") el.appendChild(icon("share"));
      else if (part === "{dots}") el.appendChild(icon("dots"));
      else if (part) el.appendChild(d.createTextNode(part));
    });
    return el;
  }

  var dlg = null;
  function help() {
    if (dlg) d.body.removeChild(dlg);
    dlg = d.createElement("dialog");
    dlg.className = "a2hs-dlg";
    dlg.setAttribute("aria-labelledby", "a2hs-title");
    var h = fill(d.createElement("h2"), t.title); h.id = "a2hs-title";
    dlg.appendChild(h);
    var steps = inApp ? t.inapp : (ios ? t.ios : t.android);
    if (!inApp) dlg.appendChild(fill(d.createElement("p"), t.lead));
    var ol = d.createElement("ol");
    steps.forEach(function (s) { ol.appendChild(fill(d.createElement("li"), s)); });
    dlg.appendChild(ol);
    var ok = d.createElement("button");
    ok.type = "button"; ok.className = "a2hs-ok"; ok.textContent = t.close;
    function shut() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
    ok.addEventListener("click", shut);
    dlg.appendChild(ok);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) shut(); });
    d.body.appendChild(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    ok.focus();
  }

  function click() {
    if (deferred && !inApp) {
      var p = deferred; deferred = null;
      p.prompt();
      if (p.userChoice) p.userChoice.then(function (c) { if (c && c.outcome === "accepted") done(); });
      return;
    }
    help();
  }
  function done() { remember(); if (btn && btn.parentNode) btn.parentNode.removeChild(btn); btn = null; }

  function show() {
    if (btn || standalone() || stored()) return;
    btn = d.createElement("button");
    btn.type = "button"; btn.className = "a2hs-btn";
    btn.appendChild(icon("plus"));
    btn.appendChild(d.createTextNode(touch ? t.btn : t.btnDesk));
    btn.addEventListener("click", click);
    var slot = d.getElementById("a2hs-slot") || d.querySelector("header .band") || d.querySelector("header");
    if (slot) slot.appendChild(btn); else d.body.insertBefore(btn, d.body.firstChild);
  }

  /* pour une invitation propre a un site (ex. journal des pourboires) : meme chemin que le bouton */
  w.a2hs = { open: click, touch: touch };

  w.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; show(); });
  w.addEventListener("appinstalled", done);
  /* Au telephone, le bouton est la des le chargement : Chrome ne prepare son invite qu'apres un peu d'usage,
     et en attendant le bouton montre la marche a suivre. Au bureau, seulement si le navigateur sait installer. */
  function start() { if (touch) show(); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
})();
