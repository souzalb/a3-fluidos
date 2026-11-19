import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const local=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python';
const python=existsSync(local)?local:process.platform==='win32'?'python':'python3';
const result=spawnSync(python,['-m','pytest','tests','-q'],{stdio:'inherit'});
if(result.error)console.error('Crie o ambiente Python e instale requirements-dev.txt antes dos testes.');
process.exit(result.status??1);
