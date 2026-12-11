export interface ArchaicYamesOptions {
  baseUrl?: string;
  apiKey?: string;
  fetchWithPayment?: typeof fetch;
}

export declare class PaymentRequired extends Error {
  status: number;
  requirements: unknown;
}

export declare class ArchaicYames {
  constructor(opts?: ArchaicYamesOptions);
  index(): Promise<any>;
  skyToday(): Promise<any>;
  skyDay(date: string): Promise<any>;
  creationChart(chart: {
    date: string;
    time: string;
    timezone: string;
    lat?: number;
    lon?: number;
  }): Promise<any>;
  powerDays(body: object): Promise<any>;
  oneQuestion(body: object): Promise<any>;
  gateElection(body: object): Promise<any>;
  moneyCareer(body: object): Promise<any>;
  fullChart(body: object): Promise<any>;
}
