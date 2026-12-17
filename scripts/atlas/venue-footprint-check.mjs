import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const output = 'docs/data/atlas-venue-footprint-01.json';
const priorPath = 'docs/data/atlas-venue-validation-01.json';
// Deterministic planar ray casting; appropriate for these small local footprints.
// Boundary uses an explicit degree-space epsilon, not a metre accuracy claim.
export function pointInRing(point, ring) {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    const cross = (x - xi) * (yj - yi) - (y - yi) * (xj - xi);
    if (Math.abs(cross) <= 1e-12 && x >= Math.min(xi, xj) - 1e-12 && x <= Math.max(xi, xj) + 1e-12 && y >= Math.min(yi, yj) - 1e-12 && y <= Math.max(yi, yj) + 1e-12) return 'boundary';
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside ? 'inside' : 'outside';
}

function selfTest() {
  const square = [[0,0],[2,0],[2,2],[0,2],[0,0]];
  assert.equal(pointInRing([1,1], square), 'inside');
  assert.equal(pointInRing([3,1], square), 'outside');
  assert.equal(pointInRing([2,1], square), 'boundary');
  assert.equal(pointInRing([0,0], square), 'boundary');
  assert.equal(pointInRing([1.5,1.5], [[0,0],[2,0],[2,1],[1,1],[1,2],[0,2],[0,0]]), 'outside');
  assert.equal(pointInRing([1,1], [...square].reverse()), 'inside');
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
selfTest();
if (process.argv.includes('--self-test')) {
  console.log('PASS 6 containment tests: interior, exterior, edge, vertex, concavity, reversed ring');
} else if (process.argv.includes('--fetch')) {
  const previous = JSON.parse(fs.readFileSync(priorPath, 'utf8'));
  const query = '[out:json][timeout:20][maxsize:16777216];way(id:526548805,19882585,579646390);out meta geom;';
  const url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query);
  const response = await fetch(url, {
    headers: { 'User-Agent': 'SilboAtlasResearch/0.1 (bounded three-object venue footprint study)', 'Accept': 'application/json' },
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}; stop without retries or alternate server`);
  const raw = await response.json();
  if (raw.remark) throw new Error(`Server remark; stop: ${raw.remark}`);
  const rows = previous.rows.map(p => {
    const way = raw.elements.find(e => e.type === 'way' && String(e.id) === p.osm_way_candidate);
    const ring = way?.geometry?.map(c => [c.lon, c.lat]) ?? [];
    const closed = Boolean(way?.nodes?.length >= 4 && way.nodes[0] === way.nodes.at(-1));
    const nameMatch = way?.tags?.name?.normalize('NFKC').toLowerCase() === p.snapshot_name.normalize('NFKC').toLowerCase();
    const qidMatch = way?.tags?.wikidata === p.wikidata_item_id;
    const building = Boolean(way?.tags?.building && way.tags.building !== 'no');
    const complete = ring.length === way?.nodes?.length && ring.every(c => c.every(Number.isFinite));
    const containment = closed && building && nameMatch && qidMatch && complete ? pointInRing([p.coordinate.longitude,p.coordinate.latitude], ring) : null;
    return {
      venue_id:p.venue_id, snapshot_name:p.snapshot_name, wikidata_item_id:p.wikidata_item_id,
      cc0_coordinate:p.coordinate, cc0_revision_id:p.wikidata_revision_id,
      official_identity_url:p.official_url, osm_way_id:p.osm_way_candidate,
      osm_object_url:p.osm_object_url, osm_version:way?.version ?? null, osm_timestamp:way?.timestamp ?? null,
      osm_tags:way?.tags ?? null, closed_node_ring:closed, complete_geometry:complete,
      building_tag_present:building, exact_name_match:nameMatch,
      exact_wikidata_tag_match:qidMatch,
      point_in_building_ring:containment,
      review_status:containment === 'inside' ? 'source_point_within_named_osm_building_outline_precision_unchanged' : containment === 'boundary' ? 'boundary_requires_review' : containment === 'outside' ? 'outside_named_outline_hold' : 'unverified_missing_or_mismatched_building',
      production_import_eligible:false, event_venue_linkage_verified:false,
    };
  });
  // Do not retain OSM editor account identifiers; geometry provenance needs only versions/timestamps.
  const geometry = raw.elements.map(({user,uid,changeset,...e}) => e);
  const result = {
    schema_version:1, observed_at:new Date().toISOString(), scope:'Single bounded public Overpass request; research only',
    api_url:url, query, http_status:response.status, overpass_osm_base:raw.osm3s?.timestamp_osm_base,
    policies_reviewed:['https://operations.osmfoundation.org/policies/api/','https://dev.overpass-api.de/overpass-doc/en/preface/commons.html','https://www.openstreetmap.org/copyright'],
    cc0_coordinate_provenance:'Unchanged from docs/data/atlas-venue-coordinates-01.json and validation follow-up; CC0 structured Wikidata',
    osm_geometry_license:{identifier:'ODbL-1.0',attribution:'© OpenStreetMap contributors',copyright_url:'https://www.openstreetmap.org/copyright',license_url:'https://opendatacommons.org/licenses/odbl/1-0/',scope:'osm_geometry and OSM-derived comparison results; not relicensed as CC0'},
    method:'Planar lon/lat ray casting on complete closed named building way; boundary epsilon 1e-12 degree-space cross product. No survey accuracy inferred. Not multipolygon/hole support; these way outlines only.',
    rows, osm_geometry:geometry, production_import_eligible:false,
  };
  fs.writeFileSync(output, JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(rows.map(r=>({name:r.snapshot_name,way:r.osm_way_id,closed:r.closed_node_ring,building:r.building_tag_present,nameMatch:r.exact_name_match,containment:r.point_in_building_ring,status:r.review_status}))));
} else {
  const data = JSON.parse(fs.readFileSync(output,'utf8'));
  const original = JSON.parse(fs.readFileSync('docs/data/atlas-venue-coordinates-01.json','utf8'));
  assert.equal(data.rows.length,3);
  for (const r of data.rows) {
    assert.deepEqual(r.cc0_coordinate,original.rows.find(p=>p.venue_id===r.venue_id).coordinate);
    const way=data.osm_geometry.find(e=>String(e.id)===r.osm_way_id);
    assert.equal(way.tags.wikidata,r.wikidata_item_id);
    assert.equal(way.tags.name,r.snapshot_name);
    if(r.point_in_building_ring!==null) assert.equal(pointInRing([r.cc0_coordinate.longitude,r.cc0_coordinate.latitude],way.geometry.map(p=>[p.lon,p.lat])),r.point_in_building_ring);
    assert.equal(r.production_import_eligible,false);
    assert.equal(r.event_venue_linkage_verified,false);
  }
  console.log('PASS offline: 3 unchanged UUID coordinate joins and reproducible containment results; no production acceptance');
}
}
