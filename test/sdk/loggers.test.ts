import { AxiosHeaders, AxiosRequestConfig } from 'axios';

import { envoyAxiosRequestLogger } from '../../src/sdk/loggers';

function loggedOutput(config: AxiosRequestConfig): string {
  const spy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  try {
    envoyAxiosRequestLogger(config);
    return spy.mock.calls.map((args) => args.join(' ')).join('\n');
  } finally {
    spy.mockRestore();
  }
}

describe('envoyAxiosRequestLogger', () => {
  it('does not log the Authorization header value', () => {
    const output = loggedOutput({
      method: 'get',
      headers: { Authorization: 'GGL-API-KEY FAKE-KEY-0000-1111', Accept: 'application/json' },
    });

    expect(output).not.toContain('FAKE-KEY-0000-1111');
    expect(output).toContain('Authorization');
    expect(output).toContain('application/json');
  });

  it('redacts credential headers regardless of case', () => {
    const output = loggedOutput({
      method: 'get',
      headers: {
        authorization: 'Bearer token-123',
        'X-API-Key': 'api-key-456',
        'api-key': 'brivo-key-789',
        Cookie: 'session=abc',
        IntegrationLicense: 'gallagher-license-321',
      },
    });

    expect(output).not.toContain('token-123');
    expect(output).not.toContain('api-key-456');
    expect(output).not.toContain('brivo-key-789');
    expect(output).not.toContain('session=abc');
    expect(output).not.toContain('gallagher-license-321');
  });

  it('redacts credentials when headers are an AxiosHeaders instance', () => {
    const output = loggedOutput({
      method: 'get',
      headers: new AxiosHeaders({ Authorization: 'GGL-API-KEY FAKE-KEY-2222', Accept: 'application/json' }),
    });

    expect(output).not.toContain('FAKE-KEY-2222');
    expect(output).toContain('application/json');
  });

  it('does not log basic auth credentials', () => {
    const output = loggedOutput({ method: 'get', auth: { username: 'svc-user', password: 'hunter2' } });

    expect(output).not.toContain('hunter2');
  });

  it('does not mutate the request config it returns', () => {
    const config: AxiosRequestConfig = {
      method: 'get',
      headers: { Authorization: 'GGL-API-KEY secret' },
      auth: { username: 'svc-user', password: 'hunter2' },
    };
    const spy = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    try {
      const returned = envoyAxiosRequestLogger(config);

      expect(returned.headers?.Authorization).toBe('GGL-API-KEY secret');
      expect(returned.auth?.password).toBe('hunter2');
    } finally {
      spy.mockRestore();
    }
  });
});
