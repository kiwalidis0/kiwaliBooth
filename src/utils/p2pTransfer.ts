/**
 * Zero-server peer-to-peer photostrip transfer over WebRTC (via lazy-loaded Trystero).
 * Only connects when the user explicitly opens "Send to Phone" or opens a #receive=<token> link.
 */

const P2P_APP_ID = 'kiwalibooth-p2p-transfer-v1';
const MAX_TRANSFER_BYTES = 24 * 1024 * 1024; // 24 MB safety limit
const RECEIVE_HASH_PREFIX = '#receive=';

export function generateTransferRoomToken(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export function buildReceiveUrl(roomToken: string): string {
  if (typeof window === 'undefined') {
    return `https://kiwalibooth.app/${RECEIVE_HASH_PREFIX}${roomToken}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${RECEIVE_HASH_PREFIX}${roomToken}`;
}

export function parseReceiveTokenFromHash(hash: string): string | null {
  if (!hash || !hash.startsWith(RECEIVE_HASH_PREFIX)) return null;
  const token = hash.slice(RECEIVE_HASH_PREFIX.length).trim();
  return /^[a-fA-F0-9]{12,64}$/.test(token) ? token : null;
}

export type SenderStatus = 'waiting' | 'connected' | 'sending' | 'sent' | 'error';

export interface SenderSession {
  roomToken: string;
  shareUrl: string;
  close: () => void;
}

interface TransferMetadata {
  fileName: string;
  mimeType: string;
}

/**
 * Start a P2P sender session that waits for a scanning phone to join and streams the image blob directly.
 */
export async function startP2PSender(options: {
  imageDataUrl: string;
  fileName: string;
  onStatus: (status: SenderStatus, detail?: string) => void;
  onProgress: (percent: number) => void;
}): Promise<SenderSession> {
  const roomToken = generateTransferRoomToken();
  const shareUrl = buildReceiveUrl(roomToken);

  if (typeof window === 'undefined' || typeof RTCPeerConnection === 'undefined') {
    options.onStatus('error', 'WebRTC is not supported in this browser.');
    return { roomToken, shareUrl, close: () => {} };
  }

  let closed = false;
  let leaveFn: (() => Promise<void>) | null = null;

  try {
    const response = await fetch(options.imageDataUrl);
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const mimeType = blob.type || 'image/png';

    const { joinRoom } = await import('trystero');
    if (closed) return { roomToken, shareUrl, close: () => {} };

    const room = joinRoom(
      {
        appId: P2P_APP_ID,
        password: roomToken,
        maxReceiveBytes: MAX_TRANSFER_BYTES,
      },
      roomToken
    );
    leaveFn = () => room.leave();

    const photoAction = room.makeAction<ArrayBuffer>('strip');
    const sentPeers = new Set<string>();

    const sendToPeer = async (peerId: string) => {
      if (closed || sentPeers.has(peerId)) return;
      sentPeers.add(peerId);
      options.onStatus('sending');
      options.onProgress(5);
      try {
        await photoAction.send(buffer, {
          target: peerId,
          metadata: {
            fileName: options.fileName,
            mimeType,
          },
          onProgress: (progress) => {
            if (!closed) {
              options.onProgress(Math.min(100, Math.max(5, Math.round(progress * 100))));
            }
          },
        });
        if (!closed) {
          options.onProgress(100);
          options.onStatus('sent');
        }
      } catch (err) {
        sentPeers.delete(peerId);
        if (!closed) {
          options.onStatus('error', err instanceof Error ? err.message : 'Transfer interrupted.');
        }
      }
    };

    room.onPeerJoin = (peerId) => {
      if (closed) return;
      options.onStatus('connected');
      void sendToPeer(peerId);
    };

    options.onStatus('waiting');
  } catch (err) {
    if (!closed) {
      options.onStatus('error', err instanceof Error ? err.message : 'Could not start transfer.');
    }
  }

  return {
    roomToken,
    shareUrl,
    close: () => {
      closed = true;
      leaveFn?.().catch(() => {});
    },
  };
}

export type ReceiverStatus = 'connecting' | 'receiving' | 'ready' | 'error';

export interface ReceivedFile {
  blob: Blob;
  objectUrl: string;
  fileName: string;
  mimeType: string;
}

/**
 * Join an ephemeral P2P transfer room as a receiver (phone that scanned the QR code).
 */
export async function startP2PReceiver(options: {
  roomToken: string;
  onStatus: (status: ReceiverStatus, detail?: string) => void;
  onProgress: (percent: number) => void;
  onFile: (file: ReceivedFile) => void;
}): Promise<{ close: () => void }> {
  if (typeof window === 'undefined' || typeof RTCPeerConnection === 'undefined') {
    options.onStatus('error', 'WebRTC is not supported in this browser.');
    return { close: () => {} };
  }

  let closed = false;
  let leaveFn: (() => Promise<void>) | null = null;

  try {
    options.onStatus('connecting');
    const { joinRoom } = await import('trystero');
    if (closed) return { close: () => {} };

    const room = joinRoom(
      {
        appId: P2P_APP_ID,
        password: options.roomToken,
        maxReceiveBytes: MAX_TRANSFER_BYTES,
      },
      options.roomToken
    );
    leaveFn = () => room.leave();

    room.makeAction<ArrayBuffer>('strip', {
      onReceiveProgress: (progress) => {
        if (closed) return;
        options.onStatus('receiving');
        options.onProgress(Math.min(99, Math.max(1, Math.round(progress * 100))));
      },
      onMessage: (data, context) => {
        if (closed) return;
        const meta = (context.metadata || {}) as Partial<TransferMetadata>;
        const mimeType =
          typeof meta.mimeType === 'string' && meta.mimeType.startsWith('image/')
            ? meta.mimeType
            : 'image/png';
        const fileName =
          typeof meta.fileName === 'string' && meta.fileName.trim()
            ? meta.fileName.replace(/[^a-zA-Z0-9._-]/g, '')
            : `kiwalibooth-strip.${mimeType === 'image/jpeg' ? 'jpg' : 'png'}`;

        const blob = new Blob([data], { type: mimeType });
        const objectUrl = URL.createObjectURL(blob);
        options.onProgress(100);
        options.onStatus('ready');
        options.onFile({ blob, objectUrl, fileName, mimeType });
      },
    });
  } catch (err) {
    if (!closed) {
      options.onStatus('error', err instanceof Error ? err.message : 'Unable to connect to sender.');
    }
  }

  return {
    close: () => {
      closed = true;
      leaveFn?.().catch(() => {});
    },
  };
}
