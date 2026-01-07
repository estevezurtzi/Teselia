# Technical Specification: Pokemon Encounter Locations

## Technical Context
- **Language/Version**: JavaScript (ES6+), HTML5, CSS3.
- **Primary Dependencies**: PokéAPI (`/pokemon/{id}/encounters`).
- **Existing Framework**: Vanilla JS with a custom CSS "Teselia/Gen V" theme.

## Technical Implementation Brief
The feature will add a "Localizaciones" section to the existing Pokémon detail modal. This section will fetch encounter data asynchronously when a Pokémon is selected. It will filter results to only show encounters from Pokémon Black, White, Black 2, and White 2.

### Key Components:
1. **Data Fetching**: `fetchEncounters(id)` will be called within `showDetails`.
2. **Filtering**: Results from PokéAPI will be filtered by `version.name` (matching `black`, `white`, `black-2`, `white-2`).
3. **Translation**: A dictionary will map English location/method names to Spanish.
4. **UI Integration**: A new container `.encounters-section` will be added to the `.modal-body`. It will use a grid or list layout with version-specific badges.

## Source Code Structure
- **app.js**: 
    - `fetchEncounters(id)`: Asynchronous fetch from PokéAPI.
    - `translateLocation(name)`: Helper for Spanish names.
    - `translateMethod(name)`: Helper for encounter methods.
    - `renderEncounters(encounterData)`: Generates the HTML for the encounters section.
    - `showDetails(pokemon)`: Updated to trigger encounter fetching.
- **style.css**:
    - `.encounters-section`: Styles for the new section (bottom right placement).
    - `.version-badge`: Base style for version indicators.
    - `.badge-black`, `.badge-white`, `.badge-black-2`, `.badge-white-2`: Version-specific colors.

## Contracts

### Data Models
**Encounter Object (from API)**:
```json
[
  {
    "location_area": { "name": "canal-ave-area", "url": "..." },
    "version_details": [
      {
        "encounter_details": [
          { "method": { "name": "walking" }, "chance": 10, ... }
        ],
        "max_chance": 10,
        "version": { "name": "black" }
      }
    ]
  }
]
```

### UI Interfaces
- **Encounters Container**: Added inside `.modal-content` (likely as part of the grid or as a standalone absolute-positioned element if "bottom right" is literal regardless of grid).

## Delivery Phases

### Phase 1: Encounter Data Integration
- **Deliverable**: Raw encounter data displayed in the modal.
- **Verification**: Open a Pokémon like Patrat and see a list of location names in the modal console or a temporary div.

### Phase 2: Translation & Version Filtering
- **Deliverable**: Only Gen V locations shown, translated to Spanish, with version labels.
- **Verification**: Confirm that only "Negro", "Blanco", "Negro 2", "Blanco 2" appear. Verify that "walking" becomes "Caminando", etc.

### Phase 3: Final UI Polish
- **Deliverable**: Styled "Localizaciones" section in the bottom right of the modal with colored badges.
- **Verification**: Visual check against the Gen V theme. Test on mobile to ensure it doesn't break the layout.

## Verification Strategy
- **Manual Test**: Click on Pokémon with known locations (e.g., #504 Patrat) and compare with official databases.
- **Edge Case Test**: Check Pokémon with no encounters (e.g., #494 Victini or event-only Pokémon) to ensure a "No se han encontrado localizaciones" message appears.
- **Theme Test**: Toggle dark/light theme and verify readability of badges.
