import { readFileSync } from 'node:fs'

function analyze(data) {
  if (!Array.isArray(data?.replicas) || !Array.isArray(data.groups) ||
      data.replicas.length > 300 || !data.groups.length || data.groups.length > 200) {
    throw new Error('Supply up to 300 replicas and between 1 and 200 groups.');
  }

  function label(value) {
    if (typeof value !== 'string' || !value.trim()) throw new Error('Labels must be nonempty strings.');
    return value.trim();
  }

  function tagSet(values) {
    if (!Array.isArray(values) || !values.length) throw new Error('Supply at least one tag.');
    return new Set(values.map(label));
  }

  function unique(items, field) {
    if (new Set(items.map(item => item[field])).size !== items.length) {
      throw new Error('Repeated ' + field + ' within a list.');
    }
    return items;
  }

  const replicas = unique(data.replicas.map(item => ({
    replica: label(item?.replica), tags: tagSet(item?.tags),
  })), 'replica');
  const groups = unique(data.groups.map(item => {
    if (!Array.isArray(item?.slots) || !item.slots.length || item.slots.length > 200) {
      throw new Error('Each group needs between 1 and 200 slots.');
    }
    return {
      group: label(item.group), station: label(item.station),
      slots: unique(item.slots.map(slot => ({ slot: label(slot?.slot), needs: tagSet(slot?.needs) })), 'slot'),
    };
  }), 'group');
  const slots = groups.flatMap(group => group.slots);
  if (slots.length > 200) throw new Error('The rotation can have at most 200 total slots.');

  const matches = new Map();
  for (const slot of slots) {
    slot.candidates = replicas.filter(replica => [...slot.needs].every(tag => replica.tags.has(tag)));
  }

  // If a replica is in use, try to move its current slot to another replica.
  // A successful chain grows the matching without dropping a filled slot.
  function assign(slot, tried) {
    for (const replica of slot.candidates) {
      if (tried.has(replica)) continue;
      tried.add(replica);
      const current = matches.get(replica);
      if (!current || assign(current, tried)) {
        matches.set(replica, slot);
        return true;
      }
    }
    return false;
  }
  for (const slot of slots) assign(slot, new Set());

  const deliveries = new Map([...matches].map(([replica, slot]) => [slot, replica.replica]));
  return {
    assigned_slots: deliveries.size,
    unfilled_slots: slots.length - deliveries.size,
    station_kits: groups.map(group => ({
      group: group.group, station: group.station,
      slots: group.slots.map(slot => ({
        slot: slot.slot, replica: deliveries.get(slot) ?? null, candidates: slot.candidates.length,
      })),
    })),
    unused_replicas: replicas.filter(replica => !matches.has(replica)).map(replica => replica.replica),
  };
}

try {
  if (process.argv.length !== 3) throw new Error('Usage: node app.mjs input.json')
  console.log(JSON.stringify(analyze(JSON.parse(readFileSync(process.argv[2], 'utf8')))))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
