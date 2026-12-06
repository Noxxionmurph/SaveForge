# Pixel Remaster: independent review follow-up (2026-12-06)

Review: SaveForge#81, review 6211797918 (no blocking defect in the wrapper, JSON packing or writer).

| Finding | Outcome |
| --- | --- |
| 1. FF1 class change never checked in game | Checked: a game-written File 3 with Warrior to Knight, Thief to Black Mage, White Mage to Warrior and Black Mage to Monk hung on "Now Loading" in the Steam game. The class picker is removed and the model refuses an FF1 class change. Logged for later. |
| 2. FF3 job change leaves commandList alone | Fixed: the job's own commands (job.csv change_command_*) go at the front. Checked in a battle: Thief had Steal, Black Mage had Magic, Scholar had Study and Alchemy, and the game's quick save kept them. |
| 3. FF1 detection is loose | Tightened: every character must list jobs 1-6 and wear only FF1 gear or FF1's empty entries. Test covers lookalikes. |
| 4. HP and KO out of step | Fixed: HP is 0 only while KO, at least 1 otherwise; the HP field follows. |
| 5. Empty names and split emoji | Fixed: a cleared name keeps the old one; names are cut by character. |
| Bag missing worn gear on open | Fixed: put back as the save opens. |
| Gear count field above the cap | Fixed: the field's max is 99 less the worn ones. |
| `__proto__` key | Fixed: kept as a plain key. |

Tests: npm test 309 pass, 0 fail; the real-save run (FFPR_DIR, 44 copies) passes; e2e ffpr_flow passes.
Kieron's FF1 and FF2 saves and all three in-use lists are back to the backups.
