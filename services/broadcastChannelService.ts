/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import type {BroadcastMessage} from '../types';

const CHANNEL_NAME = 'gemini-os-sync';
let channel: BroadcastChannel | null = null;

export const initChannel = (
  onMessage: (event: MessageEvent<BroadcastMessage>) => void,
) => {
  // Ensure any existing channel is properly closed before creating a new one.
  if (channel) {
    channel.onmessage = null; // Remove the old listener to prevent memory leaks.
    channel.close();
  }
  channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = onMessage;
};

export const postMessage = (message: BroadcastMessage) => {
  if (channel) {
    channel.postMessage(message);
  } else {
    console.warn('Broadcast channel is not initialized. Cannot post message.');
  }
};

export const closeChannel = () => {
  // The cleanup function for the channel.
  if (channel) {
    channel.onmessage = null; // Detach the message handler.
    channel.close();
    channel = null;
  }
};

export const generateSessionCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};
