// Mobile menu toggle and desktop menu behaviour. External (not inline) so the Content-Security-Policy needs no hash.
(function () {
  var nav = document.getElementById("site-nav");
  if (!nav) return;
  var list = nav.querySelector(".menu-root");
  var wide = window.matchMedia("(min-width: 900px)");
  // Toggle button for narrow screens (created here so the no-JS page has no dead control).
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "menu-toggle";
  btn.textContent = nav.getAttribute("data-toggle-label");
  list.id = "site-menu";
  btn.setAttribute("aria-controls", "site-menu");
  btn.setAttribute("aria-expanded", "false");
  nav.insertBefore(btn, list);
  var root = document.documentElement;
  root.classList.add("js");
  function setOpen(o) { btn.setAttribute("aria-expanded", String(o)); root.classList.toggle("menu-open", o); }
  btn.addEventListener("click", function () { setOpen(btn.getAttribute("aria-expanded") !== "true"); });
  function tops() { return nav.querySelectorAll(".menu-root > li > details"); }
  function closeAll() { tops().forEach(function (d) { d.open = false; }); }
  // One open top-level group at a time on desktop.
  tops().forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open && wide.matches) tops().forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
  document.addEventListener("click", function (e) {
    if (!nav.contains(e.target)) { if (wide.matches) closeAll(); }
  });
  nav.addEventListener("focusout", function (e) {
    if (wide.matches && e.relatedTarget && !nav.contains(e.relatedTarget)) closeAll();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openTop = Array.prototype.find.call(tops(), function (d) { return d.open; });
    var focusIn = nav.contains(document.activeElement);
    if (openTop) {
      closeAll();
      if (focusIn) openTop.querySelector("summary").focus();
    } else if (btn.getAttribute("aria-expanded") === "true") { setOpen(false); btn.focus(); }
  });
  wide.addEventListener("change", function () { closeAll(); setOpen(false); });
})();
