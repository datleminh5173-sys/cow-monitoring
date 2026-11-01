/**
 * Sumo Realtime Synchronization Service
 * Đồng bộ hai chiều thời gian thực giữa Web Admin (Sumo Live Studio) và Web Khách (TH True Milk).
 * Sử dụng Server-Sent Events (SSE) qua Cloudflare Tunnel + BroadcastChannel nội bộ trình duyệt.
 */

import { AiVisionConfig, getStoredAiVisionConfig, saveStoredAiVisionConfig } from './settingsStore';

export type RemoteCommandType = 
  | 'NAVIGATE'
  | 'INTRO'
  | 'SELECT_COW'
  | 'SELECT_CAMERA'
  | 'TRIGGER_ALERT'
  | 'SET_CONFIG';

export interface RemoteCommand {
  id: string;
  type: RemoteCommandType;
  payload: any;
  timestamp: number;
}

export interface SyncState {
  config: AiVisionConfig;
  lastCommand: RemoteCommand | null;
  clientsCount: number;
  isConnected: boolean;
  isHost: boolean;
}

type CommandListener = (cmd: RemoteCommand) => void;
type ConfigListener = (cfg: AiVisionConfig) => void;
type StatusListener = (state: SyncState) => void;

class SyncService {
  private broadcastChannel: BroadcastChannel | null = null;
  private eventSource: EventSource | null = null;
  private commandListeners: Set<CommandListener> = new Set();
  private configListeners: Set<ConfigListener> = new Set();
  private statusListeners: Set<StatusListener> = new Set();

  private currentState: SyncState = {
    config: getStoredAiVisionConfig(),
    lastCommand: null,
    clientsCount: 1,
    isConnected: false,
    isHost: false,
  };

  private reconnectTimer: number | null = null;

  constructor() {
    this.initBroadcastChannel();
    this.initEventSource();
  }

  private initBroadcastChannel() {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;

    try {
      this.broadcastChannel = new BroadcastChannel('sumo_cow_sync_bus');
      this.broadcastChannel.onmessage = (event) => {
        const data = event.data;
        if (!data) return;

        if (data.type === 'CONFIG_UPDATE' && data.config) {
          this.handleIncomingConfig(data.config, false);
        } else if (data.type === 'COMMAND' && data.command) {
          this.handleIncomingCommand(data.command, false);
        }
      };
    } catch (e) {
      console.warn('[SyncService] BroadcastChannel init error:', e);
    }
  }

  private initEventSource() {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;

    try {
      if (this.eventSource) {
        this.eventSource.close();
      }

      this.eventSource = new EventSource('/api/sync/events');

      this.eventSource.onopen = () => {
        this.currentState.isConnected = true;
        this.notifyStatus();
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'INIT' && data.state) {
            if (data.state.config) {
              this.handleIncomingConfig(data.state.config, false);
            }
            if (data.state.clientsCount !== undefined) {
              this.currentState.clientsCount = Math.max(1, data.state.clientsCount);
              this.notifyStatus();
            }
          } else if (data.type === 'CLIENTS_COUNT') {
            this.currentState.clientsCount = Math.max(1, data.count);
            this.notifyStatus();
          } else if (data.type === 'CONFIG_UPDATE' && data.config) {
            this.handleIncomingConfig(data.config, false);
          } else if (data.type === 'COMMAND' && data.command) {
            this.handleIncomingCommand(data.command, false);
          }
        } catch (e) {
          console.error('[SyncService] Error parsing SSE payload:', e);
        }
      };

      this.eventSource.onerror = () => {
        this.currentState.isConnected = false;
        this.notifyStatus();

        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }

        // Auto retry after 3s
        if (!this.reconnectTimer) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.initEventSource();
          }, 3000);
        }
      };
    } catch (e) {
      console.warn('[SyncService] EventSource connection failed:', e);
    }
  }

  private handleIncomingConfig(newConfig: AiVisionConfig, shouldBroadcast: boolean = true) {
    this.currentState.config = newConfig;
    saveStoredAiVisionConfig(newConfig);

    this.configListeners.forEach((listener) => {
      try {
        listener(newConfig);
      } catch (e) {
        console.error('[SyncService] Error in config listener:', e);
      }
    });

    if (shouldBroadcast) {
      this.broadcastChannel?.postMessage({ type: 'CONFIG_UPDATE', config: newConfig });
      this.pushConfigToServer(newConfig);
    }
  }

  private handleIncomingCommand(cmd: RemoteCommand, shouldBroadcast: boolean = true) {
    this.currentState.lastCommand = cmd;

    this.commandListeners.forEach((listener) => {
      try {
        listener(cmd);
      } catch (e) {
        console.error('[SyncService] Error in command listener:', e);
      }
    });

    if (shouldBroadcast) {
      this.broadcastChannel?.postMessage({ type: 'COMMAND', command: cmd });
      this.pushCommandToServer(cmd);
    }

    this.notifyStatus();
  }

  private async pushConfigToServer(config: AiVisionConfig) {
    try {
      await fetch('/api/sync/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
    } catch (e) {
      // Local fallback handled via BroadcastChannel
    }
  }

  private async pushCommandToServer(cmd: RemoteCommand) {
    try {
      await fetch('/api/sync/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cmd),
      });
    } catch (e) {
      // Local fallback handled via BroadcastChannel
    }
  }

  private notifyStatus() {
    this.statusListeners.forEach((listener) => {
      try {
        listener({ ...this.currentState });
      } catch (e) {
        console.error('[SyncService] Error in status listener:', e);
      }
    });
  }

  // --- Public API for Admin & Client components ---

  /**
   * Cập nhật và phát tán cấu hình AI (dùng bởi Admin)
   */
  public updateConfig(config: AiVisionConfig) {
    this.handleIncomingConfig(config, true);
  }

  /**
   * Phát lệnh điều khiển từ xa sang Web Khách (dùng bởi Admin)
   */
  public sendCommand(type: RemoteCommandType, payload: any) {
    const cmd: RemoteCommand = {
      id: 'cmd_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      type,
      payload,
      timestamp: Date.now(),
    };
    this.handleIncomingCommand(cmd, true);
  }

  /**
   * Lắng nghe lệnh từ Admin (dùng bởi Web Khách)
   */
  public onCommand(listener: CommandListener) {
    this.commandListeners.add(listener);
    return () => this.commandListeners.delete(listener);
  }

  /**
   * Lắng nghe cấu hình thay đổi (dùng bởi cả hai)
   */
  public onConfig(listener: ConfigListener) {
    this.configListeners.add(listener);
    return () => this.configListeners.delete(listener);
  }

  /**
   * Lắng nghe trạng thái kết nối & số lượng client
   */
  public onStatus(listener: StatusListener) {
    this.statusListeners.add(listener);
    listener({ ...this.currentState });
    return () => this.statusListeners.delete(listener);
  }

  public getState(): SyncState {
    return { ...this.currentState };
  }
}

export const syncService = new SyncService();
