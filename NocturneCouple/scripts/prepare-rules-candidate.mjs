// Prepara uma cópia privada de regras; não acessa nem altera o projeto Firebase.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const input=path.join(root,'firestore.rules.local');
const output=path.join(root,'artifacts','firestore.rules.candidate.local');
const source=await readFile(input,'utf8');
const old="d.keys().hasOnly(['date','name','amount','payer','rev','createdBy','updatedBy','createdAt','updatedAt'])";
const updated="d.keys().hasOnly(['date','name','amount','payer','rev','createdBy','updatedBy','createdAt','updatedAt','ivanShare'])\n        && (!('ivanShare' in d) || (d.ivanShare is int && d.ivanShare >= 0 && d.ivanShare <= d.amount))";
if(source.split(old).length!==2||source.includes('ivanShare'))throw new Error('As regras locais não correspondem ao modelo esperado; revisão manual necessária.');
const result=source.replace(old,updated);
if(result.replace(updated,old)!==source)throw new Error('A alteração excede o campo de divisão.');
await mkdir(path.dirname(output),{recursive:true});
try{await writeFile(output,result,{flag:'wx',mode:0o600});}
catch(error){if(error.code==='EEXIST')throw new Error('A candidata privada já existe; revise-a antes de substituí-la.');throw error;}
console.log('Candidata de regras criada em artifacts/; nenhuma regra foi publicada.');
