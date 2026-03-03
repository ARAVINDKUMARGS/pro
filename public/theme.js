
function setTheme(theme) {
  document.body.className = theme;
  localStorage.setItem("theme", theme);
}

window.onload = function() {
  const saved = localStorage.getItem("theme") || "light";
  document.body.className = saved;
};
