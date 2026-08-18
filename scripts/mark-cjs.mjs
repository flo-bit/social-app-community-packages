import {mkdir, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const directory = resolve(process.argv[2] || '')
await mkdir(directory, {recursive: true})
await writeFile(
  resolve(directory, 'package.json'),
  `${JSON.stringify({type: 'commonjs'}, null, 2)}\n`,
)
