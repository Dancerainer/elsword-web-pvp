// Only the public sparring page supplies these templates. The desktop lobby
// and the server-hosted client use the same views without a release link.
export function appendOfflineGuide(host, templateId = 'offline-guide') {
  const guide = host.ownerDocument?.getElementById?.(templateId);
  if (guide) host.append(guide.content.cloneNode(true));
}
