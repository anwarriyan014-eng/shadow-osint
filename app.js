(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const modules = {
    domain: {label:"DOMAIN NAME", description:"Look up public domain registration and RDAP information.", placeholder:"example.com", hint:"Only investigate domains you own or are authorized to assess."},
    ip: {label:"PUBLIC IP ADDRESS", description:"Look up public IP registration and network range information.", placeholder:"8.8.8.8", hint:"Use a public IP address you are authorized to investigate."},
    dns: {label:"DOMAIN NAME", description:"Query public DNS records using Google Public DNS.", placeholder:"example.com", hint:"DNS queries are sent to Google Public DNS."},
    username: {label:"YOUR USERNAME", description:"Create search links for publicly indexed pages associated with your own username.", placeholder:"your_username", hint:"Use your own username or one you have permission to audit."},
    email: {label:"YOUR EMAIL ADDRESS", description:"Check basic email format and public mail-domain DNS records. No mailbox access.", placeholder:"you@example.com", hint:"Use your own email address. Only its domain is queried."},
    metadata: {label:"LOCAL FILE", description:"Inspect basic properties of a file selected from your device.", placeholder:"Choose a file below", hint:"The file is inspected locally and is not uploaded."}
  };
  let current = "domain";
  let history = [];
  const result = $("result-area");

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  }
  function validDomain(value) {
    return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(value);
  }
  function addCard(label, value) {
    return `<div class="result-card"><small>${escapeHTML(label)}</small><strong>${escapeHTML(value || "Not supplied")}</strong></div>`;
  }
  function addLink(label, url) {
    return `<div class="result-card"><a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)} ↗</a></div>`;
  }
  function show(html) {
    result.innerHTML = html;
    result.classList.remove("hidden");
  }
  function record(description) {
    const entry = {description, time: new Date().toLocaleTimeString()};
    history.unshift(entry);
    $("metric-count").textContent = String(history.length).padStart(2, "0");
    renderHistory();
  }
  function renderHistory() {
    $("history-list").innerHTML = history.length
      ? history.map(item => `<div class="history-entry"><span>${escapeHTML(item.description)}</span><span>${escapeHTML(item.time)}</span></div>`).join("")
      : '<div class="empty-state">No activity yet. Your lookup history will appear here.</div>';
  }
  function setModule(name) {
    current = name;
    const config = modules[name];
    document.querySelectorAll("[data-module]").forEach(button => button.classList.toggle("selected", button.dataset.module === name));
    $("module-description").textContent = config.description;
    $("target-label").textContent = config.label;
    $("target").placeholder = config.placeholder;
    $("target").value = "";
    $("input-hint").textContent = config.hint;
    $("target").classList.toggle("hidden", name === "metadata");
    $("file-picker").classList.toggle("hidden", name !== "metadata");
    $("run-lookup").innerHTML = name === "metadata" ? 'Inspect local file <span>→</span>' : 'Run public lookup <span>→</span>';
    result.classList.add("hidden");
    document.querySelectorAll(".select-chip").forEach(button => button.classList.toggle("selected", button.dataset.module === name));
  }
  function navigate(page) {
    document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
    document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.page === page));
    $("crumb").textContent = page.toUpperCase().replace("-", " ");
  }
  document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.goto)));
  document.querySelectorAll("[data-module]").forEach(button => button.addEventListener("click", () => {setModule(button.dataset.module); navigate("investigate");}));

  async function queryJSON(url) {
    const response = await fetch(url, {headers: {"Accept":"application/rdap+json, application/dns-json, application/json"}});
    if (!response.ok) throw new Error(`Public lookup failed (HTTP ${response.status}). The service may be unavailable or the record may not exist.`);
    return response.json();
  }
  function fail(message) {
    show(`<div class="result-heading">LOOKUP NOT COMPLETED</div><div class="result-card"><strong>${escapeHTML(message)}</strong></div><p class="result-note">Check your input and connection, then try again. Some public services may block browser requests or temporarily be unavailable.</p>`);
  }
  async function runLookup() {
    const button = $("run-lookup");
    const value = $("target").value.trim();
    if (current !== "metadata" && !value) { fail("Enter a value to begin."); return; }
    button.disabled = true;
    button.textContent = "Querying public source…";
    try {
      if (current === "domain") {
        const domain = value.toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
        if (!validDomain(domain)) throw new Error("Enter a valid domain, such as example.com.");
        const data = await queryJSON(`https://rdap.org/domain/${encodeURIComponent(domain)}`);
        const entities = (data.entities || []).flatMap(entity => (entity.vcardArray?.[1] || []).filter(item => item[0] === "fn").map(item => item[3]));
        const events = (data.events || []).map(event => addCard(event.eventAction, event.eventDate)).join("");
        show(`<div class="result-heading">DOMAIN RDAP RESULT</div>${addCard("Domain", data.ldhName || domain)}${addCard("Status", (data.status || []).join(", ") || "Not supplied")}${addCard("Registrar", entities.join(", ") || "Not supplied")}${events}${addLink("Open ICANN registration lookup", `https://lookup.icann.org/en/lookup?name=${encodeURIComponent(domain)}`)}<p class="result-note">RDAP data is supplied by public registration services and may be redacted or incomplete.</p>`);
        record(`Domain RDAP · ${domain}`);
      } else if (current === "ip") {
        const ipv4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/.test(value);
        const ipv6 = /^[0-9a-f:]+$/i.test(value) && value.includes(":");
        if (!ipv4 && !ipv6) throw new Error("Enter a valid IPv4 or IPv6 address.");
        const data = await queryJSON(`https://rdap.org/ip/${encodeURIComponent(value)}`);
        show(`<div class="result-heading">IP REGISTRATION RESULT</div>${addCard("Query", value)}${addCard("Network name", data.name)}${addCard("Handle", data.handle)}${addCard("Country", data.country)}${addCard("Network range", `${data.startAddress || "?"} – ${data.endAddress || "?"}`)}${addLink("Open public IP information", `https://ipinfo.io/${encodeURIComponent(value)}`)}<p class="result-note">Registration country and network range do not reveal a person's exact location. IP geolocation is approximate.</p>`);
        record(`IP RDAP · ${value}`);
      } else if (current === "dns") {
        const domain = value.toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
        if (!validDomain(domain)) throw new Error("Enter a valid domain name.");
        let html = '<div class="result-heading">PUBLIC DNS RECORDS</div>';
        for (const [label, type] of [["A",1],["AAAA",28],["MX",15],["NS",2],["TXT",16]]) {
          const data = await queryJSON(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`);
          html += addCard(label, (data.Answer || []).map(answer => answer.data).join(" · ") || "No records returned");
        }
        html += '<p class="result-note">A missing answer does not necessarily mean a domain is inactive. DNS records can vary by resolver and time.</p>';
        show(html); record(`DNS records · ${domain}`);
      } else if (current === "username") {
        if (!/^[a-zA-Z0-9._-]{2,40}$/.test(value)) throw new Error("Use 2–40 letters, numbers, dots, underscores, or hyphens.");
        const q = encodeURIComponent(`"${value}"`);
        show(`<div class="result-heading">PUBLIC SEARCH LINKS</div><p class="result-note">These links open search pages. Search results may be unrelated and do not confirm account ownership.</p>${addLink("Search the web", `https://www.google.com/search?q=${q}`)}${addLink("Search GitHub users", `https://github.com/search?q=${encodeURIComponent(value)}&type=users`)}${addLink("Search public Reddit pages", `https://www.google.com/search?q=${encodeURIComponent(`site:reddit.com/user/ "${value}"`)}`)}${addLink("Search public Instagram pages", `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com "${value}"`)}`)}`);
        record(`Username self-audit · ${value}`);
      } else if (current === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("Enter a valid email format.");
        const domain = value.split("@")[1].toLowerCase();
        const data = await queryJSON(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`);
        show(`<div class="result-heading">EMAIL DOMAIN SELF-AUDIT</div>${addCard("Basic format", "Valid")}${addCard("Email domain", domain)}${addCard("MX records", (data.Answer || []).map(answer => answer.data).join(" · ") || "No MX records returned")}<p class="result-note">This does not verify whether a mailbox exists or whether the address appears in a breach. No mailbox login or email-content access is performed.</p>${addLink("Open Have I Been Pwned", "https://haveibeenpwned.com/")}`);
        record(`Email domain self-audit · ${domain}`);
      } else if (current === "metadata") {
        const file = $("local-file").files[0];
        if (!file) throw new Error("Choose a local file first.");
        show(`<div class="result-heading">LOCAL FILE PROPERTIES</div>${addCard("File name", file.name)}${addCard("MIME type", file.type || "Unknown")}${addCard("File size", `${(file.size / 1024).toFixed(2)} KB`)}${addCard("Last modified", new Date(file.lastModified).toLocaleString())}<p class="result-note">Basic properties only. This starter version does not extract EXIF or embedded metadata. The file was not uploaded.</p>`);
        record(`Local file properties · ${file.name}`);
      }
    } catch (error) {
      fail(error.message || "An unexpected error occurred.");
    } finally {
      button.disabled = false;
      button.innerHTML = current === "metadata" ? 'Inspect local file <span>→</span>' : 'Run public lookup <span>→</span>';
    }
  }
  $("run-lookup").addEventListener("click", runLookup);
  $("target").addEventListener("keydown", event => { if (event.key === "Enter") runLookup(); });
  $("clear-history").addEventListener("click", () => { history = []; $("metric-count").textContent = "00"; renderHistory(); });
  setModule("domain");
})();