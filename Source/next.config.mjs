import path from 'node:path'
export default {
 output:'standalone',experimental:{cpus:3},
 webpack(config,{webpack}){
 config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^cloudflare:workers$/,path.resolve('server/local-bindings.ts')))
 return config
 }
}
