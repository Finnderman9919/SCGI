# SC Ground Instruments

A Windows companion and landscape Android browser display for Star Citizen vehicle telemetry.

## AI development notice

This project was developed with AI assistance using OpenAI Codex. The code may contain errors and should be reviewed and tested before use.

## Run on Windows

Open the portable executable in `release`. It starts in **Demo simulation** so you can see the instruments immediately.

For development, install Node.js 22.12 or newer, then run

```powershell
npm install
npm start
```

To build the portable Windows executable, run `npm run package`. Run `npm test` for the automated tests.

## Use the display

1. Enable telemetry in Star Citizen's game options, as you did for StarDeck.
2. Select **Star Citizen live** in the desktop companion. If your game requires a telemetry passphrase, enter it in the desktop field. It is retained for the current app session.
3. Open an address listed under **Connect your Android device** on a phone or tablet on the same local network.
4. Rotate the device to landscape. The display is a web page served by the companion and requires the PC application to remain running.

The display receives readings and settings from the PC. Adjust the maximum dial speed, units and optional speed warning in the desktop window. The needle stops at the scale limit while the numeric reading continues to show the measured speed. Settings are saved on the PC.

## Instruments

- Hydrogen and quantum fuel dials when readings are available
- Speed needle and digital speed
- Hull condition ring, master mode and status icons inside the hull dial
- Lights, power and engine indicators, plus reported cooling, proximity, sensor and thruster warnings
- Vehicle name, heading, ambient temperature and local time
- >Check preview.png for reference

Dim icons are inactive or unavailable. A dash indicates a missing reading. The demo uses simulated values and occasionally activates a cooling warning to show the indicator style.

## Live data limitations

The adapter uses the game's gRPC telemetry stream and the bundled community schema. The schema and field availability can change between game versions. Ground vehicles may omit ship-oriented fields such as quantum fuel, master mode or particular warnings. The raw speed unit defaults to m/s and can be changed in the desktop settings after comparison with the in-game display. The adapter assumes fuel and hull values are fractions from 0 to 1.

The automated stream test uses a simulated gRPC server. A live Star Citizen session and specific ground vehicles have not been verified in this workspace.

## Schema attribution

The bundled `schema/telemetry.proto` comes from [SC Telemetry Deck](https://github.com/Sokren/sc-telemetry-deck), distributed under MPL-2.0. The duplicate package and syntax declarations and the import between the merged files were removed to make it load as one file. The license is in `schema/LICENSE-MPL-2.0.txt`.
