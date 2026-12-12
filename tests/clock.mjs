// Preloaded by tests only. No test route exists in server.mjs.
import {readFileSync} from 'node:fs'
const real=Date.now
Date.now=()=>{try{return +readFileSync(process.env.DATA_DIR+'/test-time','utf8')||real()}catch{return real()}}
