# Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-12-05 | Skip the Japanese Famicom Final Fantasy I. | No ROM to check it against, and no more game files are coming (Kieron). |
| 2026-12-05 | FF1 GBA/PSP: changing Level sets Exp to that level's total, and changing Exp sets the level. Stats are left alone. | The games roll stats at each level up, so the editor can't know them. Exp tables come from the games (DoS ROM, PSP disc). |
| 2026-12-05 | FF2 PSP Soul of Rebirth files are edited like any file; only members who have joined are shown and the guest picker is locked. | Soul of Rebirth games live in the same 20 files (file +0x24 = 3). Checked in PPSSPP. |
| 2026-12-06 | FF1-3 party windows show the Pixel Remaster's KO pose (lying down) for a fallen member and its kneeling pose at a quarter of max HP or less, instead of a faded standing sprite. FF2 counts HP 0 as fallen. | Matches how the Remaster draws them in battle; FF2 editors have no KO status of their own. |
| 2026-12-06 | Item lists, counts and gear pickers on every FF1-3 page show the Pixel Remaster's item-type icons (12x12, greyscale as the game keeps them). FF3 Famicom and DS/PSP use the game's own kind/type data; other versions pick by the item's name with its kind as fallback. | The Remaster tags each item name with its icon, but older versions' names differ, so a name match is the safest general rule. |
| 2026-12-06 | Pixel Remaster: every worn piece's count is the bag's total for it, and follows the bag when it changes; Final Fantasy III's arrows field edits the bag total (no separate quiver of 20). | The Steam games write it so (checked: a game re-save sets every worn entry to the bag total, and the Items menu shows arrows less the ones in hands). |
| 2026-12-06 | Pixel Remaster game checks use saves the game wrote (FF2 files saved on the world map, FF3 a new game's quick save), and Kieron's saves go back from the backups afterwards. | Kieron's rule: test only on legit game-written copies, never on originals. |
| 2026-12-06 | Pixel Remaster Final Fantasy I: no class change in the editor (class picker removed). | A save with changed classes hung on "Now Loading" in the Steam game; Kieron asked to merge now, so the safe fallback ships and the class change is logged for later. |
| 2026-12-06 | Pixel Remaster Final Fantasy III: a job change writes the job's own battle commands (job.csv change_command_*) at the front of commandList. | The game reads commandList as saved; checked in a battle with a Thief, Black Mage and Scholar made in the editor. |
