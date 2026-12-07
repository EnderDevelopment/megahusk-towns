import { world, system } from "@minecraft/server";
import { loadData, saveData, chunkKey, getTownOfPlayer, isOwner, isMember, findClaimOwner } from "./townData.js";
import { handleChatCommand, PREFIX } from "./townCommands.js";

// --- Town chat routing ---
world.beforeEvents.chatSend.subscribe((event) => {
  const player = event.sender;
  if (event.message.startsWith(PREFIX + " ")) return; // command, handled after event

  const data = loadData();
  if (data.townChat[player.id]) {
    event.cancel = true;
    const town = getTownOfPlayer(data, player.id);
    if (!town) {
      system.run(() => {
        delete data.townChat[player.id];
        saveData(data);
        player.sendMessage("§eTown chat disabled (you are no longer in a town).");
      });
      return;
    }
    const ids = new Set([town.owner, ...town.members]);
    system.run(() => {
      for (const p of world.getAllPlayers()) {
        if (ids.has(p.id)) {
          p.sendMessage(`§6[TC] §f${player.name}: §f${event.message}`);
        }
      }
    });
  }
});

// --- Commands run after the chat event so the send is not blocked ---
world.afterEvents.chatSend.subscribe((event) => {
  const player = event.sender;
  if (!event.message.startsWith(PREFIX + " ")) return;
  system.run(() => {
    try {
      handleChatCommand(player, event.message);
    } catch (e) {
      player.sendMessage("§cCommand error: " + (e && e.message ? e.message : e));
    }
  });
});

// --- Claim protection ---
world.beforeEvents.playerBreakBlock.subscribe((event) => {
  if (!isProtectedFrom(event.player, event.block.location, event.player.dimension)) {
    return;
  }
  event.cancel = true;
});

world.beforeEvents.playerPlaceBlock.subscribe((event) => {
  if (!isProtectedFrom(event.player, event.block.location, event.player.dimension)) {
    return;
  }
  event.cancel = true;
});

function isProtectedFrom(player, location, dimension) {
  const data = loadData();
  const town = findClaimOwner(data, chunkKey(dimension.id, location));
  if (!town) return false;
  if (isOwner(town, player.id) || isMember(town, player.id)) return false;
  system.run(() => player.sendMessage(`§cThis land belongs to §6${town.name}§c.`));
  return true;
}

// --- Welcome message on join ---
world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  system.run(() => event.player.sendMessage("§aBedrockTowns loaded. Type §b!town§a for commands."));
});
