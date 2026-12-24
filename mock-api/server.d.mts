export interface MockServerOptions {
  port?: number;
  dataDir?: string;
  now?: () => number;
  ipSalt?: string;
}

export interface MockServer {
  server: import("node:http").Server;
  port: number;
  url: string;
  dataDir: string;
  outboxDir: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state: any;
  sendReminders: (nowMs: number) => unknown[];
  close: () => Promise<void>;
}

export function startMockServer(options?: MockServerOptions): Promise<MockServer>;
