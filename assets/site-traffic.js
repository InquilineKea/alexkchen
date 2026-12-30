(function () {
  "use strict";
  const tag = document.currentScript;
  const slug = tag && tag.dataset.counterPath;
  if (!slug || !/^(home|[a-z0-9][a-z0-9-]*\.html)$/.test(slug) || document.getElementById("site-traffic-root")) return;
  if (!/^https?:$/.test(location.protocol)) return;
  const site = "thealexkchen.github.io";
  const whole = site + "/tracked-page-views";
  const page = slug === "home" ? site : site + "/" + slug;
  const opted = navigator.globalPrivacyControl === true || [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(x => x === "1" || x === "yes");
  const suffix = "?view=today-total&style=flat-square&color=0a6478&labelColor=334155";
  const home = slug === "home" ? document.getElementById("home-hits") : null;
  const status = slug === "home" ? document.getElementById("home-hits-status") : null;
  function link(href, label) {
    const a = document.createElement("a"); a.href=href; a.textContent=label; a.rel="noopener noreferrer"; return a;
  }
  function badge(key, label) {
    const a=link("https://hits.sh/"+key+"/", label+" statistics");
    if (opted) return a;
    a.textContent="";
    const img=document.createElement("img"); img.alt=label+" · today / total"; img.height=20;
    img.style.cssText="display:inline-block;vertical-align:middle;width:auto;max-width:100%;height:20px";
    img.referrerPolicy="no-referrer";
    img.addEventListener("error",()=>{img.remove();a.textContent=label+" counter unavailable; open statistics";},{once:true});
    a.append(img); img.src="https://hits.sh/"+key+".svg"+suffix+"&label="+encodeURIComponent(label);
    return a;
  }
  const box=document.createElement("aside");box.id="site-traffic-root";box.setAttribute("aria-label","Public hit counter");
  box.style.cssText="display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:12px auto;padding:8px 12px;max-width:1100px;color:inherit;font:12px/1.45 system-ui,sans-serif;opacity:.94;border-top:1px solid currentColor";
  if (home) {
    if (!opted) {home.hidden=false;home.referrerPolicy="no-referrer";home.src="https://hits.sh/"+page+".svg"+suffix+"&label=homepage%20views";}
    else {home.hidden=true; if(status)status.textContent="Homepage count paused by your privacy preference.";}
  } else box.append(badge(page,"this page"));
  box.append(badge(whole,"tracked site views"),link("/site-statistics.html","Traffic statistics ↗"));
  const note=document.createElement("small");note.textContent=opted?"Counting paused by your privacy preference.":"Today / total • badge requests, not unique visitors.";
  box.append(note);
  if(home && home.closest("#visitor-book")) home.closest("#visitor-book").append(box);
  else document.body.append(box);
})();

/* Network navigation, separate from the traffic counters. No query or tracking calls. */
(function(){"use strict";function mount(){if(location.pathname==="/network-search.html"||document.querySelector("[data-network-search]")||document.getElementById("network-search-button"))return;const a=document.createElement("a");a.id="network-search-button";a.href="https://thealexkchen.github.io/network-search.html";a.textContent="⌕ Network search";a.setAttribute("aria-label","Search the Alex K. Chen and InquilineKea website network");a.style.cssText="position:fixed;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:9000;background:#086b73;color:white;display:inline-flex;align-items:center;padding:9px 13px;border-radius:999px;font:600 14px/1.2 system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 9px #0004;border:1px solid #d5f4ed";document.body.append(a)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount()})();
