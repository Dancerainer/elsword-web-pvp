// Pages never opens a room, signaling channel or socket. The shared UI
// still uses this interface to persist player controls and class choices.
export function createOnlineClient({fetch:request = globalThis.fetch} = {}) {
  return {
    async api(url, method = 'GET', body) {
      const response = await request(url, {method, body:JSON.stringify(body)});
      const value = await response.json();
      if (!response.ok) throw Error(value.error ?? 'HTTP ' + response.status);
      return value;
    },
    clearMatch() {},
    close() {}
  };
}