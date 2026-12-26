"use strict";
// Optional browser-level check. Requires Playwright + Chromium.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");
const directory = path.resolve(__dirname, "..");
const contentTypes = {".html":"text/html", ".js":"application/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".webmanifest":"application/manifest+json"};
const files = new Set(["index.html","style.css","model.js","app.js","sw.js","manifest.webmanifest","icon.svg"]);
const server = http.createServer(async (req,res) => {
  const filename = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!files.has(filename)) { res.writeHead(404).end(); return; }
  try {
    res.writeHead(200,{"Content-Type":contentTypes[path.extname(filename)]});
    res.end(await fs.readFile(path.join(directory, filename)));
  } catch { res.writeHead(500).end(); }
});
async function run() {
  let browser;
  try {
    await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
    const url = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
    const context = await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844}});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error=>errors.push(error.message));
    await page.goto(url);
    await page.getByLabel("Exam name").fill("Maths");
    await page.getByLabel("Date", {exact:true}).fill("2099-01-01");
    await page.getByRole("button",{name:"Add exam",exact:true}).click();
    assert.equal(await page.locator("#next-exam").textContent(),"Maths");
    await page.getByRole("button",{name:"Edit exam Maths"}).click();
    await page.getByLabel("Exam name").fill("Mathematics");
    await page.getByRole("button",{name:"Save exam",exact:true}).click();
    assert.equal(await page.locator("#next-exam").textContent(),"Mathematics");
    await page.getByLabel("Subject", {exact:true}).fill("Maths");
    await page.getByLabel("Topic", {exact:true}).fill("Vectors");
    await page.getByRole("button",{name:"Add topic",exact:true}).click();
    await page.getByRole("checkbox",{name:"Complete Vectors (Maths)"}).check();
    assert.equal(await page.locator("#percentage").textContent(),"100%");
    await page.reload();
    assert.equal(await page.locator("#percentage").textContent(),"100%");
    assert.equal(await page.getByRole("checkbox",{name:"Complete Vectors (Maths)"}).isChecked(),true);
    await page.getByLabel("Show").selectOption("pending");
    assert.equal(await page.getByText("No topics match this filter.").isVisible(),true);
    await page.getByLabel("Show").selectOption("all");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button",{name:"Export backup",exact:true}).click();
    const download = await downloadPromise;
    const downloaded = JSON.parse(await fs.readFile(await download.path(),"utf8"));
    assert.equal(downloaded.topics[0].done,true);
    page.once("dialog", dialog=>dialog.accept());
    await page.getByRole("button",{name:"Remove topic Vectors"}).click();
    assert.equal(await page.locator("#completed").textContent(),"0 / 0");
    page.once("dialog", dialog=>dialog.accept());
    await page.locator("#import-file").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(downloaded))});
    await page.waitForFunction(()=>document.getElementById("percentage").textContent==="100%");
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.locator("#next-exam").textContent(),"Mathematics");
    assert.equal(await page.locator("#percentage").textContent(),"100%");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    assert.deepEqual(errors,[]);
    console.log("Browser smoke passed: create/edit, checklist, persistence, filter, export/import, offline reload, mobile width.");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
