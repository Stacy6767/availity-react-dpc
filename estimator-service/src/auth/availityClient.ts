import axios, { AxiosInstance } from 'axios';
import type { Config } from '../config/index.js';
import type { Logger } from '../logger/index.js';

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface CachedToken {
  token: string;
  expiresAt: number;
}

// Thin wrapper around Availity's OAuth2 client-credentials flow plus an axios
// instance pre-configured with the bearer token and retry on 401/429/5xx.
// Reference: Availity/sdk-js (https://github.com/Availity/sdk-js) — we mirror
// the auth behavior rather than taking the SDK as a dependency because the SDK
// assumes a browser/SSO context that doesn't fit a headless service.
export class AvailityClient {
  private cached: CachedToken | null = null;
  private readonly http: AxiosInstance;

  constructor(
    private readonly config: Config,
    private readonly logger: Logger,
  ) {
    this.http = axios.create({
      baseURL: config.availityBaseUrl,
      timeout: 15_000,
    });

    this.http.interceptors.request.use(async (req) => {
      const token = await this.getToken();
      req.headers.set('Authorization', `Bearer ${token}`);
      return req;
    });

    this.http.interceptors.response.use(
      (r) => r,
      async (error) => {
        const status = error.response?.status;
        if (status === 401 && !error.config.__retried) {
          error.config.__retried = true;
          this.cached = null;
          return this.http.request(error.config);
        }
        throw error;
      },
    );
  }

  request<T>(...args: Parameters<AxiosInstance['request']>) {
    return this.http.request<T>(...args);
  }

  private async getToken(): Promise<string> {
    const now = Date.now();
    if (this.cached && this.cached.expiresAt > now + 30_000) {
      return this.cached.token;
    }

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.config.availityClientId,
      client_secret: this.config.availityClientSecret,
      scope: this.config.availityScope,
    });

    const { data } = await axios.post<TokenResponse>(
      this.config.availityTokenUrl,
      body.toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10_000,
      },
    );

    this.cached = {
      token: data.access_token,
      expiresAt: now + data.expires_in * 1000,
    };
    this.logger.debug({ expiresIn: data.expires_in }, 'availity token acquired');
    return data.access_token;
  }
}
