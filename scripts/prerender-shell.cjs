// Run after any generator so navigation and support links are crawlable without JS.
const {readFileSync, writeFileSync, readdirSync} = require('node:fs');
const {resolve} = require('node:path');
const shell = require('../assets/tara-shell.js');
const root = resolve(__dirname, '..');
const ignore = new Set(['assets','fonts','homepage-source','configurator-source','seo','scripts','.git','node_modules']);
let total = 0;
function processFolder(folder) {
  for (const item of readdirSync(folder, {withFileTypes:true})) {
    const path = resolve(folder, item.name);
    if (item.isDirectory() && !ignore.has(item.name)) processFolder(path);
    if (!item.isFile() || !path.endsWith('.html')) continue;
    const original = readFileSync(path,'utf8');
    if (!original.includes('<div data-tara-header>')) continue;
    let html = original;
    for (const name of ['header','footer']) {
      const start = '<div data-tara-' + name + '>';
      const open = start + '<!--th-start-->';
      const close = '<!--th-end--></div>';
      const index = html.indexOf(start);
      if (index < 0) throw new Error('Missing '+name+' on '+path);
      const next = html.startsWith(open,index) ? html.indexOf(close,index) + close.length : index + start.length + 6;
      if (next<=index || (!html.startsWith(open,index) && !html.startsWith(start+'</div>',index))) throw new Error(path);
      html = html.slice(0,index) + open + shell[name] + close + html.slice(next);
    }
    if (original !== html) writeFileSync(path, html);
    total++;
  }
}
processFolder(root);
console.log('Checked navigation on '+total+' documents');
