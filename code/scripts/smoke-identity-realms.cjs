// Called by Identity integration tests against their isolated PostgreSQL schema/RMQ queue.
const assert = require('node:assert/strict');
const { Test } = require('@nestjs/testing');
const { ConfigModule, ConfigService } = require('@nestjs/config');
const { ValidationPipe } = require('@nestjs/common');
const { ClientProxyFactory, Transport } = require('@nestjs/microservices');
const cookieParser = require('cookie-parser');
const { IdentitySrvModule } = require('../dist/api/identity_srv/identity-srv.module');
const { AllExceptionsFilter } = require('../dist/common/exceptions/all-exception.filter');

module.exports = async function smokeIdentityRealms({ options, login, password, uuid, beforeRenew }) {
  const client = ClientProxyFactory.create({ transport: Transport.RMQ, options });
  const module = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), IdentitySrvModule],
  })
    .overrideProvider('IDENTITY_SERVICE')
    .useValue(client)
    .overrideProvider(ConfigService)
    .useValue(
      new ConfigService({
        AUTH_COOKIE: 'identity-smoke.sid',
        AUTH_COOKIE_SECURE: 'false',
        AUTH_COOKIE_SAME_SITE: 'lax',
      }),
    )
    .compile();
  const app = module.createNestApplication({ logger: false });
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  const headers = {
    'content-type': 'application/json',
    'user-agent': 'Identity realm smoke',
    'x-device-id': 'fixture-device',
  };
  let cookie;
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const http = (path, { method = 'GET', body, authenticated = true } = {}) =>
      fetch(base + path, {
        method,
        headers: { ...headers, ...(authenticated && cookie ? { cookie } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    assert.equal((await http('/v1/auth/profile')).status, 401);
    const bad = await http('/v1/auth/sign-in', { method: 'POST', body: { login, password: password + '-wrong' } });
    assert.equal(bad.status, 401);
    const signedIn = await http('/v1/auth/sign-in', { method: 'POST', body: { login, password } });
    assert.equal(signedIn.status, 200);
    const setCookie = signedIn.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/i);
    cookie = setCookie.split(';')[0];
    const profile = await http('/v1/auth/profile');
    assert.equal(profile.status, 200);
    const data = await profile.json();
    assert.equal(data.user.uuid, uuid);
    assert.equal(data.person.name, 'Staff');
    assert.equal(data.person.sex, null);
    assert.equal(JSON.stringify(data).includes('password'), false);
    await beforeRenew();
    const renewed = await http('/v1/auth/profile');
    assert.equal(renewed.status, 200);
    const rotated = renewed.headers.get('set-cookie');
    assert.ok(rotated, 'Session guard must rotate a session requiring renewal');
    const previous = cookie;
    cookie = rotated.split(';')[0];
    assert.notEqual(cookie, previous);
    assert.equal((await http('/v1/auth/profile')).status, 200);
    assert.equal((await http('/v1/auth/sign-out', { method: 'POST' })).status, 200);
    assert.equal((await http('/v1/auth/profile')).status, 401);
    return { invalidLogin: 401, signIn: 200, profile: 200, renewal: 200, signOut: 200, revoked: 401 };
  } finally {
    await app.close();
    await client.close();
  }
};
