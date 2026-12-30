// Only the public sparring page supplies this template. The desktop lobby
// and the server-hosted client use the same views without a release link.
export function appendOfflineGuide(host) {
  const guide = host.ownerDocument?.getElementById?.('offline-guide');
  if (guide) host.append(guide.content.cloneNode(true));
}
