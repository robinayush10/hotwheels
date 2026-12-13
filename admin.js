// Change this password to whatever you want
const PASSWORD = "github_pat_11A345343245675tirfgnetuhrio549ejfr54jd3ni459830239r4t5";

let currentSha = null;
let files = JSON.parse(localStorage.getItem("gh_simple_files") || '["products.json"]');

function unlock() {
  if (document.getElementById("passInput").value === PASSWORD) {
    sessionStorage.setItem("gh_simple_auth", "1");
    showAdmin();
  } else {
    document.getElementById("loginMsg").textContent = "Wrong password";
  }
}

function logout() {
  sessionStorage.removeItem("gh_simple_auth");
  location.reload();
}

function showAdmin() {
  document.getElementById("loginBox").style.display = "none";
  document.getElementById("adminBox").style.display = "block";

  ["owner", "repo", "branch", "token"].forEach(id => {
    const el = document.getElementById(id);
    el.value = localStorage.getItem("gh_simple_" + id) || el.value;
    el.oninput = () => localStorage.setItem("gh_simple_" + id, el.value.trim());
  });

  renderFiles();
}

function renderFiles() {
  const sel = document.getElementById("fileSelect");
  sel.innerHTML = "";
  files.forEach(f => {
    const opt = document.createElement("option");
    opt.value = f;
    opt.textContent = f;
    sel.appendChild(opt);
  });
  document.getElementById("currentFileLabel").textContent = sel.value || "none";
}

function addFile() {
  const name = document.getElementById("newFile").value.trim();
  if (!name) return;
  if (!files.includes(name)) {
    files.push(name);
    localStorage.setItem("gh_simple_files", JSON.stringify(files));
  }
  renderFiles();
  document.getElementById("fileSelect").value = name;
  document.getElementById("newFile").value = "";
  loadFile();
}

function getUrl() {
  const owner = document.getElementById("owner").value.trim();
  const repo = document.getElementById("repo").value.trim();
  const file = document.getElementById("fileSelect").value.trim();
  document.getElementById("currentFileLabel").textContent = file;
  return `https://api.github.com/repos/${owner}/${repo}/contents/${file}`;
}

function getHeaders() {
  const token = document.getElementById("token").value.trim();
  return {
    "Accept": "application/vnd.github+json",
    "Authorization": `Bearer ${token}`
  };
}

async function loadFile() {
  const branch = document.getElementById("branch").value.trim() || "main";
  document.getElementById("status").textContent = "Loading...";
  try {
    const res = await fetch(`${getUrl()}?ref=${branch}`, { headers: getHeaders(), cache: "no-store" });
    if (res.status === 404) {
      currentSha = null;
      document.getElementById("editor").value = "[]";
      document.getElementById("status").textContent = "New file — click Save to create it";
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    currentSha = data.sha;
    document.getElementById("editor").value = decodeURIComponent(escape(atob(data.content)));
    document.getElementById("status").textContent = "Loaded!";
  } catch (e) {
    document.getElementById("status").textContent = "Error: " + e.message;
  }
}

async function saveFile() {
  const branch = document.getElementById("branch").value.trim() || "main";
  const contentStr = document.getElementById("editor").value;
  const msg = document.getElementById("commitMsg").value.trim() || "Update database";
  document.getElementById("status").textContent = "Saving...";

  try {
    const body = {
      message: msg,
      content: btoa(unescape(encodeURIComponent(contentStr))),
      branch
    };
    if (currentSha) body.sha = currentSha;

    const res = await fetch(getUrl(), {
      method: "PUT",
      headers: { ...getHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    currentSha = data.content.sha;
    document.getElementById("commitMsg").value = "";
    document.getElementById("status").textContent = "Saved to GitHub!";
  } catch (e) {
    document.getElementById("status").textContent = "Error: " + e.message;
  }
}

if (sessionStorage.getItem("gh_simple_auth") === "1") showAdmin();
