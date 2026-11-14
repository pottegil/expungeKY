// Opens the <details> element (FAQ item) named by the URL hash.
(function () {
  function openHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView(); }
  }
  openHash();
  window.addEventListener("hashchange", openHash);
})();
