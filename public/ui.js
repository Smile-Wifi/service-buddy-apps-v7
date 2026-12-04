/* Service Buddy AI – UI helpers – FIXED NO REGEX */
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
    search: "M11 11a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4"
  };
  function svg(k){return [STRIPPED 55 bytes]+(I[k]||'')+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';}
  function fill(){document.querySelectorAll("[data-i]").forEach(function(e){var n=e.getAttribute("data-i");if(I[n])e.innerHTML=svg(n);});}

  document.addEventListener("DOMContentLoaded", function () {
    fill();
    var root=document.getElementById("drawer"), btn=document.getElementById("menuBtn"), closeBtn=document.getElementById("closeBtn"), scrim=document.getElementById("scrim");
    if(!root||!btn){console.log("drawer or menuBtn not found");return;}
    var panel=root.querySelector(".panel");
    function setOpen(o){
      root.classList.toggle("open",o);
      root.setAttribute("aria-hidden", o?"false":"true");
      btn.setAttribute("aria-expanded", o?"true":"false");
      document.body.classList.toggle("locked",o);
      if(o)setTimeout(function(){closeBtn.focus();},50);
    }
    btn.addEventListener("click",function(){setOpen(true);});
    closeBtn.addEventListener("click",function(){setOpen(false);});
    if(scrim) scrim.addEventListener("click",function(){setOpen(false);});
    if(panel) panel.querySelectorAll(".p-list a").forEach(function(a){a.addEventListener("click",function(){setOpen(false);});});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&root.classList.contains("open"))setOpen(false);});
  });
})();