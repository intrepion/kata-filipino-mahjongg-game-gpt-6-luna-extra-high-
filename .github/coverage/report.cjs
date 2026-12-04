const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const ts = require('typescript');
const { createInstrumenter } = require('istanbul-lib-instrument');
const { createCoverageMap } = require('istanbul-lib-coverage');
const { chromium } = require('playwright');
const cases = require('./cases.cjs');
const [file,css] = ['app.ts','style.css'];
const root = path.resolve(__dirname, '../..');
const resource = n => fs.readFileSync(path.join(root,n),'utf8');
const js = file.replace(/\.ts$/,'.js');
const ins = createInstrumenter({ esModules:false, parserPlugins:['typescript'] });
const transformed = ins.instrumentSync(resource(file),file);
const empty = ins.lastFileCoverage(), total = createCoverageMap({[file]:empty});
const output = ts.transpileModule(transformed,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const routes = new Map([
  ['/',['text/html; charset=utf-8',resource('index.html')]],
  ['/'+css,['text/css; charset=utf-8',resource(css)]],
  ['/'+js,['text/javascript; charset=utf-8',output]],
]);
const server = http.createServer((req,res)=>{
  const route = routes.get(new URL(req.url,'http://127.0.0.1').pathname);
  if(!route){res.writeHead(404);return res.end();}
  res.writeHead(200,{'content-type':route[0],'cache-control':'no-store'});
  res.end(route[1]);
});
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const address='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  for(const [name,run] of cases){
   const page=await browser.newPage({viewport:{width:1280,height:800}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.route('**/*',route=>new URL(route.request().url()).origin===address?route.continue():route.abort());
   const go=async seed=>{
    if(seed!==undefined) await page.addInitScript((initial)=>{
     let x=initial>>>0;
     Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
    },seed);
    assert.ok((await page.goto(address+'/')).ok());
   };
   const save=async()=>{
    const data=await page.evaluate(()=>globalThis.__coverage__);
    assert.deepEqual(Object.keys(data||{}),[file]);
    for(const k of ['statementMap','fnMap','branchMap'])assert.deepEqual(data[file][k],empty[k]);
    total.merge(data);
   };
   try {
    await run(page,go,save);
    await save();
    assert.deepEqual(errors,[]);console.log('PASS: '+name);
   }finally{await page.close();}
  }
 } finally { await browser.close(); }
 const summary=total.getCoverageSummary().data, covered=total.fileCoverageFor(file);
 console.log('Uncovered lines: '+Object.entries(covered.getLineCoverage()).filter(([,v])=>!v).map(([line])=>line).join(','));
 console.log('Uncovered branches: '+Object.entries(covered.b).filter(([,v])=>v.includes(0)).map(([i])=>covered.branchMap[i].line).join(','));
 console.log('TOTAL '+summary.lines.covered+'/'+summary.lines.total+' '+summary.branches.covered+'/'+summary.branches.total);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
