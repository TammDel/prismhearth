import {
  FactionId,
  GameAction,
  GameEvent,
  HeroGender,
  SanitizedGameState,
} from '../engine/types';

export interface LobbyPlayerInfo {
  seat: 0 | 1;
  name: string;
  faction: FactionId;
  heroGender: HeroGender;
  ready: boolean;
  connected: boolean;
}

export interface RoomSnapshot {
  code: string;
  phase: 'LOBBY' | 'IN_MATCH';
  lanUrl: string;
  joinUrl: string;
  qrSvg: string;
  yourSeat: 0 | 1;
  players: [LobbyPlayerInfo | null, LobbyPlayerInfo | null];
  rematchVotes: [boolean, boolean];
}

export type ClientMessage =
  | {
      type: 'CREATE_ROOM';
      playerToken: string;
      name: string;
      faction: FactionId;
      heroGender: HeroGender;
    }
  | {
      type: 'JOIN_ROOM';
      code: string;
      playerToken: string;
      name: string;
      faction: FactionId;
      heroGender: HeroGender;
    }
  | {
      type: 'UPDATE_LOADOUT';
      name?: string;
      faction?: FactionId;
      heroGender?: HeroGender;
      ready?: boolean;
    }
  | {
      type: 'GAME_ACTION';
      action: GameAction;
    }
  | {
      type: 'REQUEST_REMATCH';
    }
  | {
      type: 'RETURN_TO_LOBBY';
    }
  | {
      type: 'LEAVE_ROOM';
    };

export type ServerMessage =
  | {
      type: 'ROOM_UPDATE';
      room: RoomSnapshot;
    }
  | {
      type: 'MATCH_STATE';
      state: SanitizedGameState;
      events: GameEvent[];
    }
  | {
      type: 'ERROR';
      message: string;
    };
