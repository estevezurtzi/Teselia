# Feature Specification: Pokemon Encounter Locations

## User Stories

### User Story 1 - View Encounter Locations
**Acceptance Scenarios**:
1. **Given** a user has opened the detail modal for a Pokémon, **When** the data is loaded, **Then** a section in the bottom right of the modal displays the locations where that Pokémon can be found in Gen V games.
2. **Given** a Pokémon has multiple encounter methods (e.g., walking, surfing), **When** viewing the locations, **Then** both the location name and the specific method are shown.

### User Story 2 - Version Exclusivity Indicators
**Acceptance Scenarios**:
1. **Given** a Pokémon is exclusive to Pokémon Black, **When** viewing its locations, **Then** a colored badge for "Negro" is displayed next to the location or in a general "Exclusive" indicator.
2. **Given** a Pokémon is available in all Gen V versions, **When** viewing its locations, **Then** badges for all relevant versions (Black, White, Black 2, White 2) are shown or no exclusive warning is displayed.

---

## Requirements
- Fetch encounter data from PokéAPI (`/pokemon/{id}/encounters`).
- Filter encounters to only include Gen V versions: `black`, `white`, `black-2`, `white-2`.
- Translate location and method names to Spanish where possible (or use standard Spanish terminology).
- Display the information in a dedicated area within the existing detail modal (`#pokemon-modal`).
- Use colored badges to represent different versions (e.g., Black/Dark Gray for Black/Black 2, White/Light Gray for White/White 2).

## Success Criteria
- The "Encuentros" section appears in the modal for all Unova Pokémon.
- Only Gen V locations are displayed.
- Encounter methods are clearly visible.
- Version exclusivity is easily identifiable via colored badges.
