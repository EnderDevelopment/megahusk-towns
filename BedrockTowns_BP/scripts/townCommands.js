import { world } from "@minecraft/server";
import { loadData, saveData, chunkKey, getTownOfPlayer, isOwner, isMember, findClaimOwner } from "./townData.js";

export const PREFIX = "!town";

export function handleChatCommand(player, message) {
  if (!message.startsWith(PREFIX + " ")) return false;
  const rest = message.slice(PREFIX.length + 1).trim();
  const parts = rest.split(/\s+/);
  const sub = (parts[0] || "").toLowerCase();
  const args = parts.slice(1);
  const data = loadData();
  const town = getTownOfPlayer(data, player.id);

  switch (sub) {
    case "create": return cmdCreate(player, args, data);
    case "delete": return cmdDelete(player, data, town);
    case "claim": return cmdClaim(player, data, town);
    case "unclaim": return cmdUnclaim(player, data, town);
    case "info": return cmdInfo(player, data, town, args);
    case "invite": return cmdInvite(player, args, data, town);
    case "accept": return cmdAccept(player, args, data);
    case "leave": return cmdLeave(player, data, town);
    case "kick": return cmdKick(player, args, data, town);
    case "chat": return cmdChat(player, data, town);
    case "list": return cmdList(player, data);
    default:
      sendHelp(player);
  }
  return true;
}

function sendHelp(player) {
  const lines = [
    "§e--- BedrockTowns Commands ---",
    "§b!town create <name> §7- create a town",
    "§b!town delete §7- delete your town",
    "§b!town claim §7- claim the chunk you stand in",
    "§b!town unclaim §7- unclaim the chunk",
    "§b!town info [name] §7- town info",
    "§b!town invite <player> §7- invite a player",
    "§b!town accept <name> §7- accept an invite",
    "§b!town leave §7- leave your town",
    "§b!town kick <player> §7- kick a member (owner)",
    "§b!town chat §7- toggle town chat",
    "§b!town list §7- list all towns"
  ];
  for (const l of lines) player.sendMessage(l);
}

function cmdCreate(player, args, data) {
  if (data.playerTown[player.id]) {
    player.sendMessage("§cYou are already in a town. Leave it first.");
    return;
  }
  const name = (args[0] || "").trim();
  if (name.length < 3 || name.length > 24) {
    player.sendMessage("§cTown name must be 3-24 characters.");
    return;
  }
  if (data.towns[name]) {
    player.sendMessage("§cA town with that name already exists.");
    return;
  }
  data.towns[name] = { name, owner: player.id, members: [], claims: [] };
  data.playerTown[player.id] = name;
  saveData(data);
  world.sendMessage(`§a[Towns] ${player.name} founded the town §6${name}§a!`);
}

function cmdDelete(player, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (!isOwner(town, player.id)) return void player.sendMessage("§cOnly the owner can delete the town.");
  for (const id of [town.owner, ...town.members]) delete data.playerTown[id];
  for (const p of Object.keys(data.invites)) {
    data.invites[p] = data.invites[p].filter(t => t !== town.name);
  }
  delete data.towns[town.name];
  saveData(data);
  world.sendMessage(`§c[Towns] The town §6${town.name}§c was disbanded.`);
}

function cmdClaim(player, data, town) {
  if (!town) return void player.sendMessage("§cCreate or join a town first.");
  if (!isOwner(town, player.id)) return void player.sendMessage("§cOnly the owner can claim land.");
  const key = chunkKey(player.dimension.id, player.location);
  const existing = findClaimOwner(data, key);
  if (existing) {
    player.sendMessage(existing.name === town.name ? "§cThis chunk is already claimed by your town." : `§cThis chunk belongs to §6${existing.name}§c.`);
    return;
  }
  town.claims.push(key);
  saveData(data);
  player.sendMessage(`§aClaimed chunk §6${key}§a for §6${town.name}§a.`);
}

function cmdUnclaim(player, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (!isOwner(town, player.id)) return void player.sendMessage("§cOnly the owner can unclaim land.");
  const key = chunkKey(player.dimension.id, player.location);
  const idx = town.claims.indexOf(key);
  if (idx === -1) return void player.sendMessage("§cThis chunk is not claimed by your town.");
  town.claims.splice(idx, 1);
  saveData(data);
  player.sendMessage(`§aUnclaimed chunk §6${key}§a.`);
}

function cmdInfo(player, data, town, args) {
  let target = town;
  if (args.length > 0) {
    target = data.towns[args.join(" ")];
    if (!target) return void player.sendMessage("§cNo town with that name.");
  }
  if (!target) return void player.sendMessage("§cYou are not in a town. Usage: !town info <name>");
  const owner = getPlayerName(target.owner);
  const memberNames = target.members.map(getPlayerName).filter(Boolean);
  player.sendMessage(`§e--- ${target.name} ---`);
  player.sendMessage(`§7Owner: §b${owner}`);
  player.sendMessage(`§7Members: §b${memberNames.length ? memberNames.join(", ") : "none"}`);
  player.sendMessage(`§7Claims: §b${target.claims.length}`);
}

function getPlayerName(playerId) {
  for (const p of world.getAllPlayers()) {
    if (p.id === playerId) return p.name;
  }
  return playerId;
}

function cmdInvite(player, args, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (!isOwner(town, player.id)) return void player.sendMessage("§cOnly the owner can invite.");
  const targetName = (args[0] || "").toLowerCase();
  let target;
  for (const p of world.getAllPlayers()) {
    if (p.name.toLowerCase() === targetName) target = p;
  }
  if (!target) return void player.sendMessage("§cThat player is not online.");
  if (data.playerTown[target.id]) return void player.sendMessage("§cThat player is already in a town.");
  const invites = data.invites[target.id] ?? [];
  if (invites.includes(town.name)) return void player.sendMessage("§cAlready invited.");
  invites.push(town.name);
  data.invites[target.id] = invites;
  saveData(data);
  player.sendMessage(`§aInvited ${target.name} to §6${town.name}§a.`);
  target.sendMessage(`§aYou have been invited to join §6${town.name}§a. Type §b!town accept ${town.name}§a to join.`);
}

function cmdAccept(player, args, data) {
  const invites = data.invites[player.id] ?? [];
  if (invites.length === 0) return void player.sendMessage("§cYou have no invites.");
  let townName = args[0];
  if (!townName) {
    if (invites.length > 1) {
      player.sendMessage(`§eInvites: §b${invites.join(", ")}§e. Type §b!town accept <name>§e.`);
      return;
    }
    townName = invites[0];
  }
  if (!invites.includes(townName)) return void player.sendMessage("§cNo such invite.");
  const town = data.towns[townName];
  if (!town) return void player.sendMessage("§cThat town no longer exists.");
  town.members.push(player.id);
  data.playerTown[player.id] = townName;
  data.invites[player.id] = [];
  saveData(data);
  world.sendMessage(`§a[Towns] ${player.name} joined the town §6${townName}§a!`);
}

function cmdLeave(player, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (isOwner(town, player.id)) return void player.sendMessage("§cThe owner cannot leave. Use !town delete instead.");
  town.members = town.members.filter(id => id !== player.id);
  delete data.playerTown[player.id];
  saveData(data);
  world.sendMessage(`§e[Towns] ${player.name} left the town §6${town.name}§e.`);
}

function cmdKick(player, args, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (!isOwner(town, player.id)) return void player.sendMessage("§cOnly the owner can kick members.");
  const name = (args[0] || "").toLowerCase();
  let targetId;
  for (const id of town.members) {
    if (getPlayerName(id).toLowerCase() === name) targetId = id;
  }
  if (!targetId) return void player.sendMessage("§cThat player is not a member of your town.");
  town.members = town.members.filter(id => id !== targetId);
  delete data.playerTown[targetId];
  saveData(data);
  player.sendMessage(`§aKicked ${name} from §6${town.name}§a.`);
}

function cmdChat(player, data, town) {
  if (!town) return void player.sendMessage("§cYou are not in a town.");
  if (data.townChat[player.id]) {
    delete data.townChat[player.id];
    saveData(data);
    player.sendMessage("§eTown chat disabled.");
  } else {
    data.townChat[player.id] = true;
    saveData(data);
    player.sendMessage(`§eTown chat enabled. Messages go to §6${town.name}§e only.`);
  }
}

function cmdList(player, data) {
  const names = Object.keys(data.towns);
  if (names.length === 0) return void player.sendMessage("§7No towns exist yet.");
  player.sendMessage(`§eTowns (${names.length}): §b${names.join(", ")}`);
}
