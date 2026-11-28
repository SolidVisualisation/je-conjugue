const fs=require('fs');
let t=fs.readFileSync('src/template.html','utf8');
t=t.replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8'))
   .replace('/*ENGINE*/',()=>fs.readFileSync('src/engine.js','utf8'))
   .replace('/*APP*/',()=>fs.readFileSync('src/app.js','utf8'));

fs.writeFileSync('index.html',t);
console.log('built',t.length,'bytes');
