import type { ClientMessage, ServerMessage } from '~/types/presence'

// The one connection to the board that is open right now.
let socket: WebSocket | undefined

// The live connection to a board. Only this composable knows that it is a WebSocket;
// the rest of the app just sends and receives messages.
// The browser sends the login cookies along with the handshake, so the backend knows who connects.
export function useLive() {
  // Resolves once the connection is open, so no message is sent too early.
  function connect(boardId: string, onMessage: (message: ServerMessage) => void) {
    socket?.close()
    const url = `${useRuntimeConfig().public.apiBase.replace(/^http/, 'ws')}/boards/${boardId}/live`
    const connection = new WebSocket(url)
    socket = connection
    connection.addEventListener('message', event => onMessage(JSON.parse(event.data)))
    return new Promise<void>((resolve, reject) => {
      connection.addEventListener('open', () => resolve())
      connection.addEventListener('error', () => reject(new Error('Live connection failed')))
    })
  }

  // Leaving the board: the others see this person go.
  function disconnect() {
    socket?.close()
    socket = undefined
  }

  function send(message: ClientMessage) {
    socket?.send(JSON.stringify(message))
  }

  return { connect, disconnect, send }
}
