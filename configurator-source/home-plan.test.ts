import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  applyMapCounts, editCount, inferEdits, kitFromQuery, selectKit, summarize,
  withRecommendation, resetCounts, readPlanLink, type ScopeDraft,
} from './app/components/home-plan.ts';

const home = withRecommendation<ScopeDraft>({
  homeType: 'single-family', bedrooms: 3, levels: 2, goals: [], planMode: 'guided',
  rooms: 0, exteriorDoors: 0, windows: 0, smartLights: 0, thermostats: 0, doorbells: 0,
  presenceZones: 0, edits: {}, cameraCoverage: 'none', cameraZones: 0,
});

const sample = '#plan=1&kit=ai&home=single-family&bedrooms=4&levels=2';
test('shared scope uses the normal planner with automatic counts and reviewed overrides', () => {
  const draft = readPlanLink(sample, home)!;
  assert.deepEqual(draft, withRecommendation({...home, bedrooms: 4}));
  assert.equal(summarize(draft).estimatedPrice, 4999);
  const custom = readPlanLink(sample.replace('kit=ai', 'kit=camera') + '&goals=voice,existing&exteriorDoors=4&cameraZones=5', home)!;
  assert.equal(summarize(custom).estimatedPrice, 9999);
  assert.deepEqual(summarize(custom).effectiveGoals, ['voice', 'existing']);
  assert.equal(summarize(custom).countsChanged, true);
  assert.equal(custom.exteriorDoors, 4);
  assert.equal(custom.cameraZones, 5);
  assert.equal(home.bedrooms, 3);
});

test('shared scope rejects untrusted or ambiguous fields instead of silently accepting a partial plan', () => {
  for (const tail of ['price=1', 'send=true', 'approved=1', 'name=test', 'notes=hi', 'kit=camera', 'cameraZones=2',
    'constructor=1', 'goals=voice,voice', 'goals=bad', 'windows=181', 'rooms=-2', 'rooms=1.2', 'rooms=1e2', 'rooms=']) {
    assert.equal(readPlanLink(sample + '&' + tail, home), null, tail);
  }
  for (const bad of ['#plan=1', sample.replace('plan=1', 'plan=2'), sample.replace('levels=2', 'levels=0'),
    sample.replace('single-family', 'office'), sample.replace('kit=ai', 'kit=basic')]) {
    assert.equal(readPlanLink(bad, home), null);
  }
});

test('three door sensors by default, with a review flag only for changed device quantities', () => {
  for (const homeType of ['apartment', 'townhouse', 'single-family', 'other'] as const) {
    const base = withRecommendation({...home, homeType});
    assert.equal(base.exteriorDoors, 3);
    assert.equal(summarize(base).countsChanged, false);
    const changed = editCount(base, 'exteriorDoors', 2);
    assert.equal(summarize(changed).countsChanged, true);
    assert.equal(summarize(editCount(changed, 'exteriorDoors', 3)).countsChanged, false);
    assert.equal(summarize(editCount(base, 'rooms', 13)).countsChanged, false);
    const swaps = editCount(changed, 'windows', base.windows+1);
    assert.equal(summarize(swaps).plannedDevices, summarize(base).plannedDevices);
    assert.equal(summarize(swaps).countsChanged, true);
    assert.equal(summarize(resetCounts(swaps)).countsChanged, false);
  }
});

test('map counts and kit changes respect the active camera kit', () => {
  const mapped = applyMapCounts(home, 7, 0);
  assert.equal(summarize(mapped).countsChanged, true);
  const ai = selectKit(mapped, 'ai');
  assert.equal(summarize(ai).countsChanged, false);
  const restored = selectKit(ai, 'camera');
  assert.equal(summarize(restored).countsChanged, true);
  assert.equal(resetCounts(restored).cameraZones, 2);
  assert.equal(summarize(resetCounts(restored)).countsChanged, false);
});

test('kit links and pricing ignore device quantities', () => {
  assert.equal(kitFromQuery('?kit=ai'), 'ai');
  assert.equal(kitFromQuery('?ref=home&kit=camera'), 'camera');
  assert.equal(kitFromQuery('?kit=foo'), null);
  for (const count of [0, 1, 240]) {
    const ai = editCount(home, 'smartLights', count);
    const camera = selectKit(ai, 'camera');
    assert.equal(summarize(ai).estimatedPrice, 4999);
    assert.equal(summarize(editCount(camera, 'cameraZones', 40)).estimatedPrice, 9999);
    assert.equal(summarize(camera).plannedDevices, summarize(ai).plannedDevices + 2);
    assert.deepEqual(summarize(camera).effectiveGoals, summarize(ai).effectiveGoals);
  }
});

test('manual counts survive a profile change while untouched fields recalculate', () => {
  const draft = editCount(editCount(home, 'windows', 0), 'smartLights', 42);
  assert.deepEqual(inferEdits(draft), {windows: 0, smartLights: 42});
  const resized = withRecommendation({...draft, bedrooms: 6, levels: 1});
  assert.equal(resized.windows, 0);
  assert.equal(resized.smartLights, 42);
  assert.equal(resized.thermostats, 1);
  assert.notEqual(resized.rooms, home.rooms);
  assert.notEqual(withRecommendation({...resized, edits: {}}).smartLights, 42);
});

test('partial maps and package switches preserve edits, goals and custom camera zones', () => {
  const draft = editCount({...home, goals: ['voice'], planMode: 'selected'} as ScopeDraft, 'presenceZones', 5);
  const camera = applyMapCounts(draft, 7, 0);
  assert.equal(camera.presenceZones, 5);
  const ai = selectKit(camera, 'ai');
  assert.equal(ai.cameraZones, 0);
  const restored = applyMapCounts(selectKit(ai, 'camera'), 0, 8);
  assert.equal(restored.cameraZones, 7);
  assert.equal(restored.presenceZones, 8);
  assert.deepEqual(restored.goals, ['voice']);
  assert.equal(withRecommendation({...restored, bedrooms: 2}).cameraZones, 7);
});
