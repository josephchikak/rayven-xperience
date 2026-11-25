import {build} from 'esbuild';
import {mkdirSync,cpSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
for(const name of ['public','seed','schema.sql','postgres.sql','neon-services.js','database.js','server.js'])
  cpSync(name,'dist/'+name,{recursive:true});
await build({entryPoints:['public/app.js'],bundle:true,minify:true,outfile:'dist/public/app.js'});
console.log('Built dist/server.js and browser bundle.');
