export const ARMS=['old','neutral','skyA','skyB','clearA','clearB','landA','landB','waterA','waterB','curtainA','curtainB','restore'] as const;
export type Arm=typeof ARMS[number];
