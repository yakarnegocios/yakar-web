(() => {
  const label = document.querySelector("[data-yakar-year]");
  if (!label) return;
  function display(value) {
    label.textContent = " · " + value;
  }
  const year = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", year: "numeric" });
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = new Date();
    display(year.format(now));
    // Recheck at the next full hour, including midnight in Lima.
    timer = setTimeout(refresh, 3600000 - now.getTime() % 3600000);
  }
  refresh();
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
})();
