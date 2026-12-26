// uygulamadaki koşu motorunun bir döngüsü (40 duruş): node motor.js kosucu.bin cikti.json
const fs=require('fs'),m={exports:{}};new Function('module','exports',fs.readFileSync(__dirname+'/../../app/runner.js','utf8')).call(m.exports,m,m.exports);const R=m.exports.RUNNER,b=fs.readFileSync(process.argv[2]);R.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
fs.writeFileSync(process.argv[3],JSON.stringify([...Array(40).keys()].map(i=>Object.fromEntries(Object.entries(R.bones(i/40,{v:2.9,cad:178,fat:.2,mus:.5})).map(([k,q])=>[k,{R:q.R,t:q.t}])))));
