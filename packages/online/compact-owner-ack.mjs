export const COMPACT_OWNER_ACK_VERSION = 1;
const tag = 'a1';
const fields = ['accepted', 'matchId', 'sequence', 'ownerReceipt', 'consumedActionIds', 'consumedHitIds'];
const ownerFields = ['epoch', 'frameSeq'];
const counter = value => Number.isSafeInteger(value) && value >= 0;
const room = value => typeof value === 'string' && value.length > 0 && value.length <= 128;
const exactFields = (value, keys) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

function receiptIds(value, maximum) {
  if (!Array.isArray(value) || value.length > maximum) return false;
  if (!value.length) return true;
  const unique = new Set();
  for (const id of value) {
    if (!counter(id) || unique.has(id)) return false;
    unique.add(id);
  }
  return true;
}

/** Only a complete positive owner receipt has this representation. Omitted
 * receipt lists have different application semantics from empty lists. */
export function encodeCompactOwnerAck(ack) {
  if (ack?.accepted !== true || !room(ack.matchId) || !counter(ack.sequence)
      || !counter(ack.ownerReceipt?.epoch) || !counter(ack.ownerReceipt.frameSeq)
      || !receiptIds(ack.consumedActionIds, 16) || !receiptIds(ack.consumedHitIds, 128)
      || !exactFields(ack, fields) || !exactFields(ack.ownerReceipt, ownerFields)) return null;
  const tuple = [tag, ack.matchId, ack.sequence, ack.ownerReceipt.epoch, ack.ownerReceipt.frameSeq];
  if (ack.consumedActionIds.length || ack.consumedHitIds.length) tuple.push(ack.consumedActionIds);
  if (ack.consumedHitIds.length) tuple.push(ack.consumedHitIds);
  return tuple;
}

export function decodeCompactOwnerAck(tuple) {
  if (!Array.isArray(tuple) || tuple.length < 5 || tuple.length > 7 || tuple[0] !== tag
      || !room(tuple[1]) || !counter(tuple[2]) || !counter(tuple[3]) || !counter(tuple[4])
      || (tuple.length >= 6 && !receiptIds(tuple[5], 16))
      || (tuple.length === 7 && !receiptIds(tuple[6], 128))) throw Error('invalid-compact-owner-ack');
  return {type: 'ack', data: {
    accepted: true, sequence: tuple[2], consumedActionIds: tuple[5] ?? [], consumedHitIds: tuple[6] ?? [],
    ownerReceipt: {epoch: tuple[3], frameSeq: tuple[4]}, matchId: tuple[1],
  }};
}
