const tables = new Map(Object.entries({
  items: "物品索引", catalog: "配方与商店", gather: "采集", quests: "任务", details: "物品详情",
}).map(([key, label]) => [key, { label, phase: "checking", bytes: 0 }]));

let panel, sizes, frame, versionState = "checking";

export function showCacheStatus() {
  panel = document.getElementById("cache-status");
  document.getElementById("cache-retry").onclick = () => location.reload();
  render();
}

function schedule() {
  if (panel && !frame) frame = requestAnimationFrame(render);
}

export function reportManifest(manifest) {
  sizes = manifest?.sizes;
  versionState = manifest ? "checked" : "offline";
  schedule();
}

export function reportAsset(name, phase, bytes = 0) {
  const table = tables.get(name);
  if (!table) return; // Optional first-search shortcuts are not required for the full library.
  Object.assign(table, { phase, bytes });
  schedule();
}

function render() {
  frame = null;
  const all = [...tables.values()];
  const select = phase => all.filter(t => t.phase === phase);
  const failed = select("failed");
  const updating = select("updating");
  const pending = all.filter(t => ["checking", "downloading", "saving"].includes(t.phase));
  const available = all.length - pending.length - failed.length - updating.length;
  const active = [...pending, ...updating];
  const names = rows => rows.map(t => t.label).join("、");
  const measured = [...tables.keys()].every(key => sizes?.[key] > 0);
  let total = 0, loaded = 0;
  for (const [key, table] of tables) {
    const size = measured ? sizes[key] : 1;
    total += size;
    if (!active.includes(table) && table.phase !== "failed") loaded += size;
    else if (measured) loaded += Math.min(size, table.bytes);
  }
  const percent = active.length || failed.length ? Math.min(99, Math.floor(100 * loaded / total)) : 100;
  let title, hint, state = "loading";
  if (active.length) {
    title = updating.length ? "正在更新百科资料" : select("downloading").length ? "正在下载百科资料"
      : select("saving").length ? "正在保存百科资料" : "正在检查本地缓存";
    hint = (updating.length ? "正在更新" : "待完成") + " · " + names(active);
    if (!failed.length && active.length <= 2) hint += updating.length ? "（当前可用）" : "（可先搜索）";
    if (failed.length) hint += " · 下载失败 " + names(failed);
  } else if (failed.length) {
    state = "failed";
    title = "百科资料未下载完整";
    hint = names(failed) + "下载失败" + (available ? "，已加载的资料仍可用" : "，请检查网络后重试");
  } else if (select("memory").length) {
    state = "memory";
    title = "百科已加载，未全部缓存";
    hint = "部分资料仅本次可用，下次打开需重新下载";
  } else if (select("stale").length) {
    state = "stale";
    title = "正在使用上次缓存";
    hint = names(select("stale")) + "更新失败，可继续查询";
  } else if (versionState === "checking") {
    title = "百科已就绪，正在检查更新";
    hint = "可使用本地缓存";
  } else {
    state = "ready";
    title = select("updated").length ? "百科更新已缓存" : "百科缓存完成";
    hint = select("updated").length ? "下次打开使用新资料" : versionState === "offline"
      ? "未能检查更新，可继续使用本地资料" : "全部资料已就绪，市场价格单独联网刷新";
  }
  panel.dataset.state = state;
  const label = document.getElementById("cache-label");
  if (label.textContent !== title) label.textContent = title;
  document.getElementById("cache-detail").textContent = hint;
  document.getElementById("cache-count").textContent = `${available}/${all.length} 项 · ${percent}%`;
  const progress = document.getElementById("cache-progress");
  progress.value = percent;
  progress.setAttribute("aria-valuetext", `${title}，${percent}%，已就绪 ${available} 项，共 ${all.length} 项`);
  document.getElementById("cache-symbol").setAttribute("d", state === "ready" ? "M4 12l5 5L20 6" :
    state === "loading" ? "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" : "M12 4v10m0 4v2");
  document.getElementById("cache-retry").hidden = active.length > 0 || !(failed.length || select("stale").length || select("updated").length);
}
