// A fake `WebSocket` for the web app's tests. test-setup.ts installs it before each test;
// a test plays the server through `FakeSocket.latest()`.
import {
  ClientMessageSchema,
  type ClientMessage,
  type ServerMessage,
} from '@mini-trading/contracts';

export class FakeSocket extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSING = 2;
  readonly CLOSED = 3;

  static instances: FakeSocket[] = [];

  /** The socket the app opened last. */
  static latest(): FakeSocket {
    const socket = FakeSocket.instances.at(-1);
    if (!socket) throw new Error('The app has not opened a socket');
    return socket;
  }

  readonly url: string;
  readyState = FakeSocket.CONNECTING;
  /** What the app sent, parsed with the contract. */
  readonly sent: ClientMessage[] = [];

  constructor(url: string | URL) {
    super();
    this.url = String(url);
    FakeSocket.instances.push(this);
  }

  send(data: string) {
    if (this.readyState !== FakeSocket.OPEN) throw new Error('send() on a socket that is not open');
    this.sent.push(ClientMessageSchema.parse(JSON.parse(data)));
  }

  close() {
    this.serverClose();
  }

  // The server's side.

  open() {
    this.readyState = FakeSocket.OPEN;
    this.dispatchEvent(new Event('open'));
  }

  /** Sends a message to the app: a typed one, or raw text to test invalid input. */
  receive(message: ServerMessage | string) {
    const data = typeof message === 'string' ? message : JSON.stringify(message);
    this.dispatchEvent(new MessageEvent('message', { data }));
  }

  serverClose() {
    if (this.readyState === FakeSocket.CLOSED) return;
    this.readyState = FakeSocket.CLOSED;
    this.dispatchEvent(new CloseEvent('close'));
  }
}
