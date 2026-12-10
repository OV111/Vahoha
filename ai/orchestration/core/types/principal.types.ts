export interface Principal {
  userId: string;
  sessionId?: string;
  roles: string[];
  permissions: string[];
}
