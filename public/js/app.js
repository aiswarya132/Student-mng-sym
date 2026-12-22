document.querySelectorAll('form[action^="/deleteuser/"]').forEach((f) =>
  f.addEventListener("submit", (e) => { if (!confirm("Are you sure?")) e.preventDefault(); })
);
