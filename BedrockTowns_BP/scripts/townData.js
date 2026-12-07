import { world } from "@minecraft/server";

const DATA_KEY = "bedrocktowns:data";

// Data shape:
// {
//   towns: { "<townName>": { name, owner (player id), members: [playerId], claims: ["<dimId>:<cx>:<cz>"] } },
//   playerTown: { "<playerId>": "<townName>" },
//   invites: { "<playerId>": ["<townName>"] },
//   townChat: { "<playerId>": true }
// }

export function loadData() {
  const raw = world.getDynamicProperty(DATA_KEY);
  if (typeof raw !== "string") {
    return { towns: {}, playerTown: {}, invites: {}, townChat: {} };
  }
  try {
    const data = JSON.parse(raw);
    return {
      towns: data.towns ?? {},
      playerTown: data.playerTown ?? {},
      invites: data.invites ?? {},
      townChat: data.townChat ?? {}
    };
  } catch {
    return { towns: {}, playerTown: {}, invites: {}, townChat: {} };
  }
}

export function saveData(data) {
  world.setDynamicProperty(DATA_KEY, JSON.stringify(data));
}

export function chunkKey(dimensionId, location) {
  const cx = Math.floor(location.x / 16);
  const cz = Math.floor(location.z / 16);
  return `${dimensionId}:${cx}:${cz}`;
}

export function getTownOfPlayer(data, playerId) {
  const townName = data.playerTown[playerId];
  if (!townName) return undefined;
  return data.towns[townName];
}

export function isOwner(town, playerId) {
  return town && town.owner === playerId;
}

export function isMember(town, playerId) {
  return town && (town.owner === playerId || town.members.includes(playerId));
}

export function findClaimOwner(data, key) {
  for (const town of Object.values(data.towns)) {
    if (town.claims.includes(key)) return town;
  }
  return undefined;
}
