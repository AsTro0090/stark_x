/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */

export interface AppDefinition {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface InteractionData {
  id: string;
  type: string;
  value?: string;
  elementType: string;
  elementText: string;
  appContext: string | null;
}

export interface ToastData {
  message: string;
  type: 'info' | 'success' | 'error';
}

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  timestamp: number;
}

export interface ActivityNotification {
  id: string;
  message: string;
  timestamp: number;
  senderId: string;
}

export interface SessionData {
  messages: ChatMessage[];
  activity: ActivityNotification[];
}

// Discriminated union for broadcast messages
export type BroadcastMessage =
  | {
      type: 'join-request';
      payload: {code: string};
      senderId: string;
    }
  | {
      type: 'join-success';
      payload: SessionData;
      senderId: string;
      recipientId: string; // Ensure only the correct client joins
    }
  | {
      type: 'join-fail';
      payload: {reason: 'code-not-found'};
      senderId: string;
      recipientId: string;
    }
  | {
      type: 'activity';
      payload: ActivityNotification;
      senderId: string;
    }
  | {
      type: 'chat';
      payload: ChatMessage;
      senderId: string;
    };
