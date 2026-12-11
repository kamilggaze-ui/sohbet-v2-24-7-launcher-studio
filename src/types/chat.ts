export interface ChatRoom {
  id: string;
  name: string;
  description: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: number;
}

export interface OnlineUser {
  clientId: string;
  name: string;
  roomId: string;
}

export type ServerToClientEvent =
  | {
      type: 'state:init';
      rooms: ChatRoom[];
      messages: ChatMessage[];
      onlineUsers: OnlineUser[];
      activeRoomId: string;
    }
  | {
      type: 'room:created';
      room: ChatRoom;
    }
  | {
      type: 'message:created';
      message: ChatMessage;
    }
  | {
      type: 'message:deleted';
      id: string;
      roomId: string;
    }
  | {
      type: 'presence:update';
      onlineUsers: OnlineUser[];
    }
  | {
      type: 'typing:update';
      roomId: string;
      typingUsers: string[];
    };

export type ClientToServerEvent =
  | {
      type: 'user:identify';
      clientId: string;
      name: string;
      roomId: string;
    }
  | {
      type: 'room:join';
      roomId: string;
    }
  | {
      type: 'room:create';
      name: string;
      description?: string;
    }
  | {
      type: 'message:create';
      id: string;
      roomId: string;
      text: string;
    }
  | {
      type: 'message:delete';
      id: string;
      roomId: string;
    }
  | {
      type: 'typing:set';
      roomId: string;
      isTyping: boolean;
    };
