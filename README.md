# BedrockTowns

A HuskTowns-style town and land claim system for Minecraft Bedrock Edition,
delivered as a behavior pack add-on (Script API, `@minecraft/server`).

## Install

1. Open the packed `.mcaddon` file on a device with Minecraft Bedrock Edition,
   or import the behavior pack folder into `development_behavior_packs`.
2. Activate the behavior pack on your world. Cheats/experiments for scripts must
   be enabled (Beta APIs experiment in older versions).
3. Type `!town` in chat to see the command list.

## Commands

| Command | Description |
|---|---|
| `!town create <name>` | Create a town (you become owner) |
| `!town delete` | Delete your town (owner only) |
| `!town claim` | Claim the chunk you stand in (owner only) |
| `!town unclaim` | Unclaim the chunk you stand in (owner only) |
| `!town info [name]` | Show info about a town |
| `!town invite <player>` | Invite an online player (owner only) |
| `!town accept [name]` | Accept an invite and join |
| `!town leave` | Leave your town (owner cannot leave) |
| `!town kick <player>` | Kick a member (owner only) |
| `!town chat` | Toggle town-only chat |
| `!town list` | List all towns |

## Features

- Towns with owner, members and invites.
- Chunk-based land claims per dimension (`<dimension>:<chunkX>:<chunkZ>`).
- Claim protection: players outside the town cannot break or place blocks in
  claimed chunks.
- Town chat channel (`!town chat`).
- Data is stored in a world dynamic property, so it persists with the world.

## Notes

- Only block breaking/placing is protected by default; explosions, pistons and
  other world-affecting events are not intercepted by this add-on.
- Off-line player names are shown as their raw player id until they rejoin.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/2ed33d49-7821-417b-a56e-6ad3482f5cb1?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=2ed33d49-7821-417b-a56e-6ad3482f5cb1
