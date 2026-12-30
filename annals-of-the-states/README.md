# Annals of the States

[Play the original browser game](https://thealexkchen.github.io/annals-of-the-states.html).

An independent, historical-counterfactual grand strategy sandbox: 26 starting scenarios, 116 geographic model districts, seasonal game turns, diplomatic covenants, resource production, court reforms, armies and AI decisions. Chen and Cai are distinct states in early starts, with five modeled adjacency edges in 707 BCE. These are generalized political-geographical scenarios, not surveyed historical borders. Retain historical reading links embedded in data.js; historical events determine starting conditions but do not dictate play after the first turn. 

- `data.js`: scenario descriptions, political entities, district anchors, approximate ownership and source links.
- `engine.js`: seeded game state and seasonal rules.
- `app.js`: SVG district map, panels, platform interactions, browser saves and JSON export/import.
- `music.js`: original procedural score, enabled only by player gesture, inspired by pentatonic instrument timbres. No samples, external audio or reconstructed historical melodies.

Run from the parent site using a static HTTP server. No build, package installation, account or backend. Verified all 26 starting configurations, multi-season engine runs and a live browser campaign as Cai: Spring to Summer 707 BCE with five Chen–Cai border links. The military and economic model is deliberately abstract; numerical game outcomes are illustrative, not historical estimates.
