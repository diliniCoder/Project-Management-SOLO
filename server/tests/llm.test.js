import { test } from 'node:test'
import assert from 'node:assert/strict'
import { draftPlan, activeProvider, extractJson, retry } from '../planning/llm.js'

retry.delays = [0, 0] // keep the retry tests fast

const ctx = { definition: 'A mobile app for booking tuition classes with payments.', projectName: 'TuitionGo', teamSize: 3, startDate: '2026-12-07' }

function fakeGemini(answers) {
    const calls = []
    globalThis.fetch = async (url, init) => {
        calls.push({ url, body: JSON.parse(init.body), headers: init.headers })
        const text = answers.shift()
        return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    }
    return calls
}

test('missing key gives a clear 503', async () => {
    delete process.env.GEMINI_API_KEY
    process.env.LLM_PROVIDER = 'gemini'
    assert.equal(activeProvider().ready, false)
    await assert.rejects(draftPlan(ctx), (e) => e.status === 503 && /GEMINI_API_KEY/.test(e.message))
})

test('a plan with a loop is sent back with the errors and fixed on retry', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const loop = JSON.stringify({ tasks: [{ id: 'T1', title: 'Design', durationDays: 2 }, { id: 'T2', title: 'Build', durationDays: 5 }], dependencies: [{ before: 'T1', after: 'T2' }, { before: 'T2', after: 'T1' }] })
    const fixed = '```json\n' + JSON.stringify({ tasks: [{ id: 'T1', title: 'Design', durationDays: 2, phase: 'Design' }, { id: 'T2', title: 'Build', durationDays: 5, phase: 'Development' }], dependencies: [{ before: 'T1', after: 'T2' }] }) + '\n```'
    const calls = fakeGemini([loop, fixed])
    const r = await draftPlan(ctx)
    assert.equal(r.ok, true)
    assert.equal(r.attempts, 2)
    assert.equal(calls.length, 2)
    assert.equal(calls[0].headers['x-goog-api-key'], 'test-key')
    assert.ok(!calls[0].url.includes('test-key'), 'key must not be in the URL')
    const feedback = calls[1].body.contents.at(-1).parts[0].text
    assert.match(feedback, /loop: T1 -> T2 -> T1/)
    assert.match(calls[0].body.contents[0].parts[0].text, /<project_definition>/)
})

test('gives up after 3 bad answers with a readable message', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    fakeGemini(['not json', 'still not', '{"tasks": []}'])
    await assert.rejects(draftPlan(ctx), (e) => e.status === 502 && /could not produce a valid plan/.test(e.message))
})

test('provider errors do not leak details', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({ error: 'secret details' }) })
    await assert.rejects(draftPlan(ctx), (e) => /busy or the free quota/.test(e.message) && !/secret/.test(e.message))
})

const goodPlan = JSON.stringify({ tasks: [{ id: 'T1', title: 'Design', durationDays: 2, phase: 'Design' }, { id: 'T2', title: 'Build', durationDays: 5, phase: 'Development' }], dependencies: [{ before: 'T1', after: 'T2' }] })

function scriptedFetch(statuses) {
    const calls = []
    globalThis.fetch = async () => {
        const status = statuses.shift() ?? 200
        calls.push(status)
        return status === 200
            ? { ok: true, status, json: async () => ({ candidates: [{ content: { parts: [{ text: goodPlan }] } }] }) }
            : { ok: false, status, json: async () => ({}) }
    }
    return calls
}

test('a busy provider (503) is tried again and the plan still arrives', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const calls = scriptedFetch([503, 503, 200])
    const r = await draftPlan(ctx)
    assert.equal(r.ok, true)
    assert.deepEqual(calls, [503, 503, 200])
})

test('gives up after 3 tries when the provider stays busy', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const calls = scriptedFetch([503, 503, 503, 200])
    await assert.rejects(draftPlan(ctx), (e) => e.status === 502 && /error \(503\)/.test(e.message))
    assert.equal(calls.length, 3)
})

test('errors that a retry cannot fix (bad key) are not retried', async () => {
    process.env.GEMINI_API_KEY = 'test-key'
    const calls = scriptedFetch([403, 200])
    await assert.rejects(draftPlan(ctx), (e) => e.status === 502)
    assert.equal(calls.length, 1)
})

test('extractJson handles fences and chatter', () => {
    assert.deepEqual(extractJson('Here you go:\n```json\n{"a":1}\n```'), { a: 1 })
    assert.deepEqual(extractJson('{"a":2}'), { a: 2 })
})
