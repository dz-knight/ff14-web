const http=require("node:http");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert=require("node:assert/strict");
const {gzipSync}=require("node:zlib");
const fs=require("node:fs");
const {handleRequest}=require("./serve-static-utf8");
const {once}=require("node:events");

async function test() {
  const hits=[];
  let outage=false, changed=false;
  const server=http.createServer((req,res)=>{
    const path=new URL(req.url,"http://localhost").pathname;
    if (!/^\/data\/web\/[a-z0-9-]+\.json$/.test(path)) return handleRequest(req,res);
    hits.push(path);
    if(outage) return res.writeHead(503).end();
    let data=fs.readFileSync(require("node:path").join(__dirname,"..",path));
    if(changed && path.endsWith("manifest.json")){
      const manifest=JSON.parse(data);
      manifest.versions.items="test-update";
      data=Buffer.from(JSON.stringify(manifest));
    }
    const body=gzipSync(data);
    setTimeout(()=>res.writeHead(200,{"Content-Type":"application/json","Content-Encoding":"gzip","Cache-Control":"no-store"}).end(body),
      80+body.length/32);
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    const base="http://127.0.0.1:"+server.address().port+"/";
    await page.route("**/*",route=>{
      const url=route.request().url();
      if(url.includes("/__icon")||url.includes("fonts.")||url.includes("cafemaker"))return route.abort();
      if(url.startsWith(base))return route.continue();
      if(url.includes("universalis.app"))return; // Simulate a stalled market API.
      return route.abort();
    });
    async function visit(label) {
      hits.length=0;
      const start=Date.now();
      await page.goto(base+"?q=高山茶",{waitUntil:"domcontentloaded"});
      await page.locator("#item-overview h3").filter({hasText:"高山茶"}).waitFor({timeout:3000});
      const nameMs=Date.now()-start;
      await page.locator('[data-profit-recipe-id="5275"]').waitFor({timeout:3500});
      console.log(label,{nameMs,recipeMs:Date.now()-start,files:hits.slice()});
      assert.match(await page.locator("#price-table-body").innerText(),/正在读取/);
    }
    const first = Date.now();
    await page.goto(base + "?q=高山", { waitUntil: "domcontentloaded" });
    await page.locator(".result-item__name").filter({hasText:"高山茶"}).first().waitFor({timeout:3000});
    console.log("cold prefix", Date.now() - first, "ms");
    assert.equal(await page.locator(".result-item__name").count(), 26);

    await page.goto("about:blank");
    await page.context().newCDPSession(page).then(session =>
      session.send("Storage.clearDataForOrigin", { origin: base, storageTypes: "indexeddb" }));
    await visit("cold");
    // The exact result arrives first. Wait for the independent full index write before reload.
    const count = await page.evaluate(async () => {
      const { state } = await import("./js/state.js");
      await state.mappingRequest;
      return state.itemMappingEntries.length;
    });
    assert.equal(count, require("../data/item_mapping.min.json").Entries.length);
    await visit("warm");
    assert.deepEqual(hits,["/data/web/manifest.json"]);
    outage=true;
    await visit("offline data");
    assert.deepEqual(hits,["/data/web/manifest.json"]);
    outage=false;
    changed=true;
    await visit("version changed");
    await page.waitForResponse(r=>r.url().includes("items.json?v=test-update"),{timeout:10000});
    assert.deepEqual(hits,["/data/web/manifest.json","/data/web/items.json"]);
    await page.evaluate(async () => { await (await import("./js/state.js")).state.mappingRequest; });
    await page.locator("#item-search").fill("高山");
    await page.locator("#item-search").press("Enter");
    await page.locator(".result-item__name").filter({hasText:"高山茶"}).first().waitFor({timeout:2000});
    assert.equal(await page.locator(".result-item__name").count(),26);
    const direct = Date.now();
    await page.goto(base + "?type=item&id=36060", {waitUntil:"domcontentloaded"});
    await page.locator('[data-profit-recipe-id="5275"]').waitFor({timeout:2000});
    assert.match(await page.locator("#item-overview").innerText(), /高山茶/);
    console.log("cached direct ID", Date.now()-direct, "ms");
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
    server.close();
  }
}
test().catch(err=>{console.error(err);process.exitCode=1});
