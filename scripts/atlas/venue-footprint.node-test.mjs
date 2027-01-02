import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pointInRing} from './venue-footprint-check.mjs';

test('local footprint handles edges, concavity and winding without changing coordinate precision', () => {
  const ring = [[0,0],[2,0],[2,2],[0,2],[0,0]];
  assert.equal(pointInRing([1,1],ring),'inside');
  assert.equal(pointInRing([3,1],ring),'outside');
  assert.equal(pointInRing([2,1],ring),'boundary');
  assert.equal(pointInRing([0,0],ring),'boundary');
  assert.equal(pointInRing([1,1],[...ring].reverse()),'inside');
  assert.equal(pointInRing([1.5,1.5],[[0,0],[2,0],[2,1],[1,1],[1,2],[0,2],[0,0]]),'outside');
});

test('saved three-venue comparison preserves CC0 points and separates ODbL geometry', () => {
  const load = name => JSON.parse(readFileSync(new URL('../../docs/data/'+name,import.meta.url)));
  const receipt = load('atlas-venue-footprint-01.json');
  const coordinates = load('atlas-venue-coordinates-01.json');
  assert.equal(receipt.osm_geometry_license.identifier,'ODbL-1.0');
  assert.equal(receipt.rows.length,3);
  for (const row of receipt.rows) {
    assert.deepEqual(row.cc0_coordinate,coordinates.rows.find(x=>x.venue_id===row.venue_id).coordinate);
    const geometry = receipt.osm_geometry.find(x=>String(x.id)===row.osm_way_id);
    assert.equal(geometry.tags.wikidata,row.wikidata_item_id);
    assert.equal(geometry.tags.name,row.snapshot_name);
    assert.equal(geometry.nodes[0],geometry.nodes.at(-1));
    assert.equal(geometry.nodes.length,geometry.geometry.length);
    assert.equal(pointInRing([row.cc0_coordinate.longitude,row.cc0_coordinate.latitude],geometry.geometry.map(p=>[p.lon,p.lat])),row.point_in_building_ring);
    assert.equal(row.production_import_eligible,false);
    assert.equal(row.event_venue_linkage_verified,false);
    assert.equal(geometry.user,undefined);
    assert.equal(geometry.uid,undefined);
  }
});
