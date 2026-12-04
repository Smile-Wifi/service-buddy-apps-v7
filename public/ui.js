/* Service Buddy AI – UI helpers – FIXED v3 NO REGEX SYNTAX ERROR */
(function () {
  var I = {
    home: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
    grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    cal: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    user: "M6 19c1-3 4-4 6-4s5 1 6 4M12 10a3 3 0 100-6 3 3 0 000 6z",
    chat: "M4 4h16v12H9l-5 4z",
    close: "M5 5l14 14M19 5L5 19",
    clock: "M12 2a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
    vol: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6",
    mute: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6",
    search: "M11 11a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    settings: "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"
  };
  function svg(k){
    if(!I[k]) return "";
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+I[k]+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function fill(){
    document.querySelectorAll("[data-i]").forEach(function(e){
      var n=e.getAttribute("data-i");
      if(I[n]) e.innerHTML=svg(n);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    fill();
    var root=document.getElementById("drawer");
    var btn=document.getElementById("menuBtn");
    var closeBtn=document.getElementById("closeBtn");
    var scrim=document.getElementById("scrim");
    if(!root||!btn){console.error("drawer or menuBtn missing");return;}
    var panel=root.querySelector(".panel");
    function setOpen(o){
      root.classList.toggle("open",o);
      root.setAttribute("aria-hidden", o?"false":"true");
      btn.setAttribute("aria-expanded", o?"true":"false");
      document.body.classList.toggle("locked",o);
      if(o) setTimeout(function(){closeBtn.focus();},50);
    }
    btn.addEventListener("click",function(){setOpen(true);});
    closeBtn.addEventListener("click",function(){setOpen(false);});
    if(scrim) scrim.addEventListener("click",function(){setOpen(false);});
    if(panel) panel.querySelectorAll(".p-list a").forEach(function(a){a.addEventListener("click",function(){setOpen(false);});});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&root.classList.contains("open"))setOpen(false);});
    console.log("Service Buddy UI loaded - hamburger fixed");
  });
})();

// Tap sound toggle
(function(){
  var KEY="sb_sound";
  function enabled(){try{return localStorage.getItem(KEY)!=="off";}catch(e){return true;}}
  document.addEventListener("DOMContentLoaded",function(){
    var b=document.getElementById("soundToggle");
    if(!b) return;
    function paint(){var on=enabled();b.textContent="Tap sound: "+(on?"On":"Off");b.setAttribute("aria-pressed",on?"true":"false");}
    b.addEventListener("click",function(){try{localStorage.setItem(KEY,enabled()?"off":"on");}catch(e){}paint();});
    paint();
  });
})();

// Logo fallback
document.addEventListener("DOMContentLoaded",function(){
  document.querySelectorAll('img[src="/logo.png"]').forEach(function(img){
    img.addEventListener("error",function(){this.src="/icon.svg";});
  });
});
