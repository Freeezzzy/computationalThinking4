import type { Peer, PresenceChanges, ServerMessage } from '~/types/presence'

// Who else is on the board, where their mouse is, what they see and what they have selected.
// None of it is saved; the server only passes it on.
export function usePresence() {
  const live = useLive()
  const peers = useState<Peer[]>('peers', () => [])

  function receive(message: ServerMessage) {
    if (message.type === 'peers') peers.value = message.peers
    if (message.type === 'join') peers.value = [...peers.value, message.peer]
    if (message.type === 'leave') peers.value = peers.value.filter(peer => peer.id !== message.id)
    if (message.type === 'presence') {
      peers.value = peers.value.map(peer => (peer.id === message.id ? { ...peer, ...message.changes } : peer))
    }
  }

  // Tells the others about this user's own cursor, view or selection.
  function share(changes: PresenceChanges) {
    live.send({ type: 'presence', changes })
  }

  function clear() {
    peers.value = []
  }

  return { peers: readonly(peers), receive, share, clear }
}
