import { test } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { atlasConnection } from '../src/atlas.js'

const seed = 'cluster-shard-00-00.example.mongodb.net'
const second = 'cluster-shard-00-01.example.mongodb.net'
const hosts = seed + ':27017,' + second + ':27018'
const auth = 'sample:encoded%40password%2F%23%3F@'

test('official seed list keeps credentials, ports and replica set options and avoids SRV lookup', () => {
  const input =
    'mongodb://' +
    auth +
    hosts +
    '/mixtape_test?ssl=true&replicaSet=atlas-example-shard-0&authSource=admin&retryWrites=true&w=majority'
  const { uri, ...options } = atlasConnection(input)
  assert.equal(uri, input)
  const client = new mongoose.mongo.MongoClient(uri, options)
  assert.equal(client.options.srvHost, undefined)
  assert.deepEqual(
    client.options.hosts.map((host) => host.toString()),
    hosts.split(','),
  )
  assert.equal(client.options.tls, true)
  assert.equal(client.options.dbName, 'mixtape_test')
  assert.equal(client.options.replicaSet, 'atlas-example-shard-0')
  assert.equal(client.options.credentials.source, 'admin')
})

for (const scheme of ['mongodb+srv', 'mongodb']) {
  const base = scheme + '://' + seed
  test(
    scheme +
      ' uses verified TLS and preserves custom and default database names',
    () => {
      for (const [suffix, name] of [
        ['', 'mixtape'],
        ['/?retryWrites=true', 'mixtape'],
        ['/caf%C3%A9?tls=true', 'café'],
      ]) {
        const { uri, ...options } = atlasConnection(base + suffix)
        const { options: driver } = new mongoose.mongo.MongoClient(uri, options)
        assert.equal(driver.dbName, name)
        assert.equal(driver.tls, true)
        assert.notEqual(driver.rejectUnauthorized, false)
        assert.equal(driver.checkServerIdentity, undefined)
      }
    },
  )
  test(
    scheme + ' rejects settings that disable TLS or server verification',
    () => {
      for (const query of [
        'TLS=false',
        'ssl=false',
        'tls=true&SSL=false',
        'tls=true&TLS=false',
        'tlsInsecure=true',
        'tlsAllowInvalidCertificates=true',
        'tlsAllowInvalidHostnames=true',
        'rejectUnauthorized=false',
      ]) {
        assert.throws(
          () => atlasConnection(base + '/?' + query),
          /requires TLS/,
        )
      }
    },
  )
  test(
    scheme + ' rejects invalid database names and malformed encoding',
    () => {
      for (const name of [
        'bad%2Fname',
        'bad.name',
        'a/../b',
        '%2e',
        'a%00b',
        '%zz',
        'é'.repeat(32),
      ]) {
        assert.throws(() => atlasConnection(base + '/' + name), /database name/)
      }
    },
  )
}

test('every host must belong to Atlas, including all seeds in a standard URI', () => {
  for (const address of [
    'localhost',
    '127.0.0.1',
    '[::1]',
    seed + ',localhost:27017',
    'localhost,' + seed,
    seed + '.unrelated.org',
    seed + ',',
    seed + ':65536',
    seed + ':0',
    seed + ':bad',
  ]) {
    assert.throws(
      () => atlasConnection('mongodb://' + address + '/db'),
      /Atlas/,
    )
  }
  for (const address of ['localhost', hosts, seed + ':27017']) {
    assert.throws(
      () => atlasConnection('mongodb+srv://' + address + '/db'),
      /Atlas/,
    )
  }
})

test('invalid URI diagnostics identify the setting without exposing credentials', () => {
  for (const input of [
    undefined,
    '',
    'https://' + seed,
    'mongodb://sample:secret%xx@' + seed,
    'mongodb://' + auth + seed + '/db#fragment',
  ]) {
    assert.throws(
      () => atlasConnection(input, 'TEST_MONGODB_URI'),
      (error) =>
        error.message.includes('TEST_MONGODB_URI') &&
        !/sample:|secret|encoded%40/.test(error.message),
    )
  }
})
