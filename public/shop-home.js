/* Keep a Shop link on the desk homepage after the desk script hydrates. */
(function () {
  function ensure() {
    var nav = document.querySelector(".night-links");
    if (!nav || nav.querySelector('a[href="/shop"], a[href="/shop/"]')) return;
    var contact = nav.querySelector('a[data-launch="contact"]');
    var link = document.createElement("a");
    link.href = "/shop/";
    link.draggable = false;
    link.textContent = "Shop";
    if (contact) nav.insertBefore(link, contact);
    else nav.appendChild(link);
  }

  ensure();
  if (typeof MutationObserver === "function") {
    new MutationObserver(ensure).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }
})();
