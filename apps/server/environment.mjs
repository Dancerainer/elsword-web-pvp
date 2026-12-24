// Read individual options at startup. Never copy or log the environment.
// An empty primary value is explicit. Let each option keep its own default rules.
export function serverSetting(name, env = process.env) {
  return env['WEB_PVP_' + name] ?? env['RF_' + name];
}

export function listenOptions(env = process.env) {
  return {
    host: serverSetting('HOST', env) || '127.0.0.1',
    port: Number(serverSetting('PORT', env) || 4196)
  };
}
