const pokedexGrid = document.getElementById('pokedex-grid');
const searchInput = document.getElementById('search');
const typeFilter1 = document.getElementById('type-filter-1');
const typeFilter2 = document.getElementById('type-filter-2');
const modal = document.getElementById('pokemon-modal');
const modalBody = document.getElementById('modal-body');
const closeModalBtn = document.querySelector('.close-modal');

let allPokemon = [];
let currentPokemonForms = [];
let currentFormIndex = 0;
let currentPokemonData = null;
let currentFlavorText = "";
let currentGender = 'male'; // 'male' or 'female'
let currentShiny = false;
let hasGenderDifferences = false;

// Unova Region Range (Gen V)
const START_ID = 494; // Victini
const END_ID = 649;   // Genesect

const TYPES = [
    'normal', 'fire', 'water', 'grass', 'electric', 'ice', 
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 
    'rock', 'ghost', 'dragon', 'dark', 'steel'
];

const TYPE_NAMES_ES = {
    'normal': 'Normal', 'fire': 'Fuego', 'water': 'Agua', 'grass': 'Planta',
    'electric': 'Eléctrico', 'ice': 'Hielo', 'fighting': 'Lucha', 'poison': 'Veneno',
    'ground': 'Tierra', 'flying': 'Volador', 'psychic': 'Psíquico', 'bug': 'Bicho',
    'rock': 'Roca', 'ghost': 'Fantasma', 'dragon': 'Dragón', 'dark': 'Siniestro',
    'steel': 'Acero', 'fairy': 'Hada'
};

const STAT_NAMES_ES = {
    'hp': 'PS',
    'attack': 'Ataque',
    'defense': 'Defensa',
    'special-attack': 'Ataque Esp.',
    'special-defense': 'Defensa Esp.',
    'speed': 'Velocidad'
};

const VERSION_NAMES_ES = {
    'black': 'Negro',
    'white': 'Blanco',
    'black-2': 'Negro 2',
    'white-2': 'Blanco 2'
};

const ENCOUNTER_METHODS_ES = {
    'walking': 'Caminando',
    'surfing': 'Surfeando',
    'super-rod': 'Pesca (Súper)',
    'good-rod': 'Pesca (Buena)',
    'old-rod': 'Pesca (Vieja)',
    'gift-pokemon': 'Regalo',
    'cave-spots': 'Fenómeno (Cueva)',
    'grass-spots': 'Fenómeno (Hierba)',
    'bridge-spots': 'Fenómeno (Puente)',
    'dark-grass': 'Hierba Oscura',
    'surf-spots': 'Fenómeno (Agua)'
};

async function fetchEncounters(id) {
    try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}/encounters`);
        if (!res.ok) return [];
        return await res.json();
    } catch (e) {
        console.error("Error fetching encounters:", e);
        return [];
    }
}

function formatLocationName(name) {
    return name
        .replace(/-/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase())
        .replace('Unova ', '')
        .trim();
}

function renderEncounters(encounters) {
    const genVVersions = ['black', 'white', 'black-2', 'white-2'];
    const filteredEncounters = [];

    encounters.forEach(loc => {
        loc.version_details.forEach(detail => {
            if (genVVersions.includes(detail.version.name)) {
                detail.encounter_details.forEach(enc => {
                    const method = enc.method.name;
                    const location = formatLocationName(loc.location_area.name);
                    
                    let existing = filteredEncounters.find(e => e.location === location && e.method === method);
                    if (existing) {
                        if (!existing.versions.includes(detail.version.name)) {
                            existing.versions.push(detail.version.name);
                        }
                    } else {
                        filteredEncounters.push({
                            location: location,
                            method: method,
                            versions: [detail.version.name]
                        });
                    }
                });
            }
        });
    });

    if (filteredEncounters.length === 0) {
        return '<div class="no-encounters">No se han encontrado localizaciones en Teselia.</div>';
    }

    // Sort by location name
    filteredEncounters.sort((a, b) => a.location.localeCompare(b.location));

    return filteredEncounters.map(enc => `
        <div class="encounter-item">
            <div class="encounter-header">
                <span class="encounter-location">${enc.location}</span>
                <span class="encounter-method">${ENCOUNTER_METHODS_ES[enc.method] || enc.method}</span>
            </div>
            <div class="version-badges">
                ${enc.versions.map(v => `<span class="version-badge badge-${v}">${VERSION_NAMES_ES[v]}</span>`).join('')}
            </div>
        </div>
    `).join('');
}

function initFilters() {
    TYPES.forEach(type => {
        const option1 = document.createElement('option');
        option1.value = type;
        option1.textContent = TYPE_NAMES_ES[type];
        option1.style.backgroundColor = getTypeColor(type);
        option1.style.color = 'white';
        typeFilter1.appendChild(option1);
        
        const option2 = document.createElement('option');
        option2.value = type;
        option2.textContent = TYPE_NAMES_ES[type];
        option2.style.backgroundColor = getTypeColor(type);
        option2.style.color = 'white';
        typeFilter2.appendChild(option2);
    });
}

async function fetchUnovaPokemon() {
    try {
        const promises = [];
        for (let i = START_ID; i <= END_ID; i++) {
            promises.push(fetch(`https://pokeapi.co/api/v2/pokemon/${i}`).then(res => res.json()));
        }

        const results = await Promise.all(promises);
        
        allPokemon = results.map(data => {
            const baseName = data.name.split('-')[0];
            const capitalizedName = baseName.charAt(0).toUpperCase() + baseName.slice(1);
            
            return {
                id: data.id,
                name: capitalizedName,
                types: data.types.map(t => t.type.name),
                sprite: data.sprites.versions['generation-v']['black-white'].front_default || data.sprites.front_default,
                stats: data.stats,
                height: data.height,
                weight: data.weight,
                base_experience: data.base_experience
            };
        });

        renderPokemon(allPokemon);
    } catch (error) {
        console.error('Error fetching Pokémon:', error);
        pokedexGrid.innerHTML = '<div class="loading">ERROR DE CONEXIÓN. REINICIANDO...</div>';
    }
}

function renderPokemon(pokemonList) {
    pokedexGrid.innerHTML = '';
    
    if (pokemonList.length === 0) {
        pokedexGrid.innerHTML = '<div class="loading">SIN COINCIDENCIAS</div>';
        return;
    }

    pokemonList.forEach(pokemon => {
        const card = document.createElement('div');
        card.className = 'pokemon-card';
        card.onclick = () => showDetails(pokemon);
        
        const typeTags = pokemon.types.map(type => 
            `<span class="type-tag" style="color: ${getTypeColor(type)}; border-color: ${getTypeColor(type)}22">${TYPE_NAMES_ES[type]}</span>`
        ).join('');

        card.innerHTML = `
            <span class="pokemon-id">#${pokemon.id.toString().padStart(3, '0')}</span>
            <img class="pokemon-sprite" src="${pokemon.sprite}" alt="${pokemon.name}" loading="lazy">
            <h3 class="pokemon-name">${pokemon.name}</h3>
            <div class="types">
                ${typeTags}
            </div>
        `;
        
        pokedexGrid.appendChild(card);
    });
}

async function showDetails(pokemon) {
    console.log('[DEBUG SHOWDETAILS] Pokémon recibido:', pokemon.id, pokemon.name);
    modalBody.innerHTML = '<div class="loading">ACCEDIENDO A DATOS...</div>';
    modal.classList.add('active');

    currentFormIndex = 0;
    currentGender = 'male';
    currentShiny = false;
    currentPokemonForms = [];
    currentPokemonData = pokemon;

    // Fetch species info and forms
    let flavorText = "No hay datos disponibles.";
    try {
        const speciesRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemon.id}`);
        const speciesData = await speciesRes.json();
        hasGenderDifferences = speciesData.has_gender_differences;
        const entry = speciesData.flavor_text_entries.find(e => e.language.name === 'es') || 
                      speciesData.flavor_text_entries.find(e => e.language.name === 'en');
        flavorText = entry ? entry.flavor_text.replace(/[\n\f]/g, ' ') : flavorText;

        // Fetch forms for this Pokémon
        try {
            const formsRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`);
            const formsData = await formsRes.json();
            
            console.log('[DEBUG] formsData.forms.length:', formsData.forms.length);
            
            let baseFormName = pokemon.name.split('-')[0].trim().toLowerCase();
            let shouldFetchMultipleForms = false;
            let specialForms = null;
            
            if (baseFormName === 'kyurem') {
                shouldFetchMultipleForms = true;
                specialForms = ['kyurem', 'kyurem-white', 'kyurem-black'];
            } else if (baseFormName === 'tornadus') {
                shouldFetchMultipleForms = true;
                specialForms = ['tornadus-incarnate', 'tornadus-therian'];
            } else if (baseFormName === 'thundurus') {
                shouldFetchMultipleForms = true;
                specialForms = ['thundurus-incarnate', 'thundurus-therian'];
            } else if (baseFormName === 'landorus') {
                shouldFetchMultipleForms = true;
                specialForms = ['landorus-incarnate', 'landorus-therian'];
            } else if (baseFormName === 'keldeo') {
                shouldFetchMultipleForms = true;
                specialForms = ['keldeo-ordinary', 'keldeo-resolute'];
            } else if (baseFormName === 'meloetta') {
                shouldFetchMultipleForms = true;
                specialForms = ['meloetta-aria', 'meloetta-pirouette'];
            } else if (baseFormName === 'basculin') {
                shouldFetchMultipleForms = true;
                specialForms = ['basculin-red-striped', 'basculin-blue-striped'];
            } else if (baseFormName === 'darmanitan') {
                shouldFetchMultipleForms = true;
                specialForms = ['darmanitan-standard', 'darmanitan-zen'];
            } else if (formsData.forms && formsData.forms.length > 1) {
                shouldFetchMultipleForms = true;
            }
            
            if (shouldFetchMultipleForms) {
                let formsDetails = [];
                if (specialForms) {
                    formsDetails = await Promise.all(specialForms.map(async formName => {
                        const pokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${formName}`).then(res => res.ok ? res.json() : null).catch(() => null);
                        return { pokemonData, formData: pokemonData ? { name: formName } : null };
                    }));
                } else {
                    formsDetails = await Promise.all(formsData.forms.map(async form => {
                        const formData = await fetch(`https://pokeapi.co/api/v2/pokemon-form/${form.name}`).then(res => res.ok ? res.json() : null).catch(() => null);
                        let pokemonData = null;
                        if (formData) {
                            pokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${form.name}`).then(res => res.ok ? res.json() : null).catch(() => null);
                        }
                        return { pokemonData, formData };
                    }));
                }
                
                const validForms = formsDetails.filter(({ pokemonData, formData }) => pokemonData !== null || formData !== null);
                
                if (validForms.length > 0) {
                        const spriteOverrides = {
                            'kyurem-white': {
                                normal: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10023.png',
                                shiny: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/646-white.png'
                            },
                            'kyurem-black': {
                                normal: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10022.png',
                                shiny: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/646-black.png'
                            }
                        };
                    
                        currentPokemonForms = validForms.map(({ pokemonData, formData }) => {
                            let sprite = pokemon.sprite;
                            let spriteFemale = null;
                            let spriteShiny = null;
                            let spriteShinyFemale = null;
                            
                            // Verificar si es una forma especial con sprite override
                            if (spriteOverrides[formData.name]) {
                                sprite = spriteOverrides[formData.name].normal;
                                spriteShiny = spriteOverrides[formData.name].shiny;
                            } else if (pokemonData) {
                                // Sprites normales
                                sprite = pokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_default || pokemonData.sprites?.front_default || pokemon.sprite;
                                spriteFemale = pokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_female || pokemonData.sprites?.front_female;
                                
                                // Sprites shiny
                                spriteShiny = pokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny || pokemonData.sprites?.front_shiny;
                                spriteShinyFemale = pokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny_female || pokemonData.sprites?.front_shiny_female;
                            } else if (formData.sprites?.front_default) {
                                sprite = formData.sprites.front_default;
                                spriteFemale = formData.sprites.front_female;
                                spriteShiny = formData.sprites.front_shiny;
                                spriteShinyFemale = formData.sprites.front_shiny_female;
                            }
                        
                        if (pokemonData) {
                            return {
                                name: pokemonData.name,
                                formNames: formData?.form_names || [],
                                sprite: sprite,
                                spriteFemale: spriteFemale,
                                spriteShiny: spriteShiny,
                                spriteShinyFemale: spriteShinyFemale,
                                stats: pokemonData.stats,
                                types: pokemonData.types.map(t => t.type.name)
                            };
                        } else {
                            return {
                                name: formData.name,
                                formNames: formData.form_names || [],
                                sprite: sprite,
                                spriteFemale: spriteFemale,
                                spriteShiny: spriteShiny,
                                spriteShinyFemale: spriteShinyFemale,
                                stats: formsData.stats,
                                types: pokemon.types
                            };
                        }
                    });
                } else {
                    const basePokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`).then(res => res.json());
                    const spriteFemale = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_female || basePokemonData.sprites?.front_female;
                    const spriteShiny = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny || basePokemonData.sprites?.front_shiny;
                    const spriteShinyFemale = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny_female || basePokemonData.sprites?.front_shiny_female;
                    
                    currentPokemonForms = [{
                        name: pokemon.name,
                        formNames: [],
                        sprite: pokemon.sprite,
                        spriteFemale: spriteFemale,
                        spriteShiny: spriteShiny,
                        spriteShinyFemale: spriteShinyFemale,
                        stats: pokemon.stats,
                        types: pokemon.types
                    }];
                }
            } else {
                const basePokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`).then(res => res.json());
                const spriteFemale = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_female || basePokemonData.sprites?.front_female;
                const spriteShiny = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny || basePokemonData.sprites?.front_shiny;
                const spriteShinyFemale = basePokemonData.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny_female || basePokemonData.sprites?.front_shiny_female;
                
                currentPokemonForms = [{
                    name: pokemon.name,
                    formNames: [],
                    sprite: pokemon.sprite,
                    spriteFemale: spriteFemale,
                    spriteShiny: spriteShiny,
                    spriteShinyFemale: spriteShinyFemale,
                    stats: pokemon.stats,
                    types: pokemon.types
                }];
            }
        } catch (e) {
            console.error("Error fetching forms data", e);
            const basePokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`).then(res => res.json()).catch(() => null);
            const spriteShiny = basePokemonData?.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny || basePokemonData?.sprites?.front_shiny;
            const spriteShinyFemale = basePokemonData?.sprites?.versions?.['generation-v']?.['black-white']?.front_shiny_female || basePokemonData?.sprites?.front_shiny_female;
            
            currentPokemonForms = [{
                name: pokemon.name,
                formNames: [],
                sprite: pokemon.sprite,
                spriteFemale: null,
                spriteShiny: spriteShiny,
                spriteShinyFemale: spriteShinyFemale,
                stats: pokemon.stats,
                types: pokemon.types
            }];
        }
    } catch (e) {
        console.error("Error fetching species data", e);
    }

    currentFlavorText = flavorText;
    renderModalContent(pokemon, flavorText);

    // Fetch and render encounters after showing modal
    fetchEncounters(pokemon.id).then(encounters => {
        const listContainer = modalBody.querySelector('.encounters-list');
        if (listContainer) {
            listContainer.innerHTML = renderEncounters(encounters);
        }
    });
}

function toggleShiny() {
    currentShiny = !currentShiny;
    
    // Agregar animación al botón shiny
    const shinyBtn = document.querySelector('.shiny-toggle');
    if (shinyBtn) {
        shinyBtn.classList.add('animate');
        setTimeout(() => shinyBtn.classList.remove('animate'), 300);
    }
    
    renderModalContent(currentPokemonData, currentFlavorText);
}

function toggleGender() {
    currentGender = currentGender === 'male' ? 'female' : 'male';
    
    // Actualizar inmediatamente la interfaz para una transición suave
    const thumb = document.querySelector('.toggle-thumb');
    if (thumb) {
        // Actualizar la clase para activar la transición CSS
        thumb.className = `toggle-thumb ${currentGender}`;
        
        // Actualizar el símbolo
        const symbol = thumb.querySelector('.gender-symbol');
        if (symbol) {
            symbol.textContent = currentGender === 'male' ? '♂' : '♀';
        }
    }
    
    renderModalContent(currentPokemonData, currentFlavorText);
}

function changePokemonForm(direction) {
    currentFormIndex += direction;
    if (currentFormIndex < 0) {
        currentFormIndex = currentPokemonForms.length - 1;
    } else if (currentFormIndex >= currentPokemonForms.length) {
        currentFormIndex = 0;
    }
    
    renderModalContent(currentPokemonData, currentFlavorText);
}

function renderModalContent(pokemon, flavorText) {
    console.log(`[DEBUG RENDER] currentPokemonForms:`, currentPokemonForms.length);
    console.log(`[DEBUG RENDER] currentFormIndex:`, currentFormIndex);
    console.log(`[DEBUG RENDER] hasMultipleForms:`, currentPokemonForms.length > 1);
    
    const currentForm = currentPokemonForms[currentFormIndex];
    const hasMultipleForms = currentPokemonForms.length > 1;
    const canToggleGender = hasGenderDifferences && currentForm.spriteFemale;
    
    // Determinar el sprite a mostrar según shiny y género
    let displayedSprite;
    if (currentShiny) {
        // Intentar obtener sprite shiny según género
        if (currentGender === 'female' && currentForm.spriteShinyFemale) {
            displayedSprite = currentForm.spriteShinyFemale;
        } else if (currentForm.spriteShiny) {
            displayedSprite = currentForm.spriteShiny;
        } else {
            // Si no hay sprite shiny, usar el normal
            displayedSprite = (currentGender === 'female' && currentForm.spriteFemale) ? 
                currentForm.spriteFemale : currentForm.sprite;
        }
    } else {
        displayedSprite = (currentGender === 'female' && currentForm.spriteFemale) ? 
            currentForm.spriteFemale : currentForm.sprite;
    }

    // Verificar si hay sprites shiny disponibles
    const hasShiny = currentForm.spriteShiny || currentForm.spriteShinyFemale;

    const typeTags = currentForm.types.map(type => 
        `<span class="type-tag" style="color: ${getTypeColor(type)}; border-color: ${getTypeColor(type)}">${TYPE_NAMES_ES[type]}</span>`
    ).join('');

    const statsHTML = currentForm.stats.map(s => `
        <div class="stat-row">
            <div class="stat-label">
                <span>${STAT_NAMES_ES[s.stat.name]}</span>
                <span>${s.base_stat}</span>
            </div>
            <div class="stat-bar-bg">
                <div class="stat-bar-fill" style="width: 0%; background: ${getStatColor(s.base_stat)}" data-width="${(s.base_stat / 255) * 100}%"></div>
            </div>
        </div>
    `).join('');

    let displayName = pokemon.name;
    let formName = 'Normal';
    
    const lowerBaseName = pokemon.name.toLowerCase();
    const lowerFormName = currentForm.name.toLowerCase();

    // Especial para Meloetta y Keldeo según solicitud
    if (lowerBaseName === 'meloetta') {
        displayName = 'Meloetta';
        formName = lowerFormName.includes('pirouette') ? 'Danza' : 'Aria';
    } else if (lowerBaseName === 'keldeo') {
        displayName = 'Keldeo';
        formName = lowerFormName.includes('resolute') ? 'Brío' : 'Habitual';
    } else if (lowerBaseName === 'basculin') {
        displayName = 'Basculin';
        formName = lowerFormName.includes('red') ? 'Raya Roja' : 'Raya Azul';
    } else if (lowerBaseName === 'darmanitan') {
        displayName = 'Darmanitan';
        formName = lowerFormName.includes('zen') ? 'Modo Zen' : 'Estándar';
    } else if (currentForm.formNames && currentForm.formNames.length > 0) {
        const esName = currentForm.formNames.find(fn => fn.language.name === 'es');
        formName = esName ? esName.name : (currentForm.formNames[0].name || 'Normal');
    } else {
        const nameMapping = {
            'tornadus-incarnate': 'Tornadus Avatar',
            'tornadus-therian': 'Tornadus Totem',
            'thundurus-incarnate': 'Thundurus Avatar',
            'thundurus-therian': 'Thundurus Totem',
            'landorus-incarnate': 'Landorus Avatar',
            'landorus-therian': 'Landorus Totem',
            'kyurem': 'Kyurem',
            'kyurem-black': 'Kyurem Negro',
            'kyurem-white': 'Kyurem Blanco'
        };

        if (nameMapping[lowerFormName]) {
            displayName = nameMapping[lowerFormName];
            formName = displayName;
        } else {
            formName = currentForm.name
                .replace(lowerBaseName + '-', '')
                .replace(lowerBaseName, '')
                .replace('-', ' ')
                .trim() || 'Normal';
            displayName = pokemon.name;
        }
    }

    const formLabel = hasMultipleForms ? `<span style="font-size: 0.85rem; color: var(--accent-cyan); margin-top: 0.5rem; display: block;">${formName.toUpperCase()}</span>` : '';
    const leftArrow = hasMultipleForms ? `<button class="form-nav-btn form-nav-left" onclick="changePokemonForm(-1)">‹</button>` : '';
    const rightArrow = hasMultipleForms ? `<button class="form-nav-btn form-nav-right" onclick="changePokemonForm(1)">›</button>` : '';
    const formCounter = hasMultipleForms ? `<span style="font-size: 0.7rem; color: var(--text-dim); margin-top: 0.3rem;">${currentFormIndex + 1}/${currentPokemonForms.length}</span>` : '';
    
    const genderToggle = canToggleGender ? `
        <div class="gender-toggle" onclick="toggleGender()">
            <div class="toggle-track">
                <div class="toggle-thumb ${currentGender}">
                    <span class="gender-symbol">${currentGender === 'male' ? '♂' : '♀'}</span>
                </div>
                <div class="toggle-background"></div>
            </div>
        </div>
    ` : '';
    
    const shinyToggle = hasShiny ? `
        <div class="shiny-toggle" onclick="toggleShiny()">
            <div class="shiny-track">
                <div class="shiny-indicator ${currentShiny ? 'active' : ''}">
                    <span class="shiny-star">${currentShiny ? '✦' : '✧'}</span>
                </div>
            </div>
        </div>
    ` : '';

    modalBody.innerHTML = `
        <div class="modal-grid">
            <div class="modal-header">
                <span class="pokemon-id">N.º ${pokemon.id.toString().padStart(3, '0')}</span>
                <div class="sprite-container">
                    ${shinyToggle}
                    ${genderToggle}
                    ${leftArrow}
                    <img class="modal-sprite" src="${displayedSprite}" alt="${pokemon.name}">
                    ${rightArrow}
                </div>
                ${formLabel}
                ${formCounter}
                <h2 class="pokemon-name" style="font-size: 2rem; margin-top: 1rem;">${displayName}</h2>
                <div class="types" style="justify-content: center; margin-top: 1rem;">
                    ${typeTags}
                </div>
                <p style="margin-top: 2rem; color: var(--text-dim); font-size: 0.8rem; line-height: 1.6;">
                    ${flavorText}
                </p>
                <div class="info-pills">
                    <div class="pill">
                        <span class="pill-label">ALTURA</span>
                        ${pokemon.height / 10} M
                    </div>
                    <div class="pill">
                        <span class="pill-label">PESO</span>
                        ${pokemon.weight / 10} KG
                    </div>
                    <div class="pill">
                        <span class="pill-label">BASE EXP</span>
                        ${pokemon.base_experience}
                    </div>
                </div>
            </div>
            <div class="stats-container">
                <h3 style="margin-bottom: 1.5rem; letter-spacing: 3px; color: var(--accent-cyan);">ESTADÍSTICAS BASE</h3>
                ${statsHTML}
                
                <div class="encounters-section">
                    <div class="encounters-title">
                        <span>📍 LOCALIZACIONES (TESELIA)</span>
                    </div>
                    <div class="encounters-list">
                        <div class="loading" style="font-size: 0.8rem; padding: 1rem; letter-spacing: 2px;">BUSCANDO...</div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Trigger stat animations
    setTimeout(() => {
        const bars = modalBody.querySelectorAll('.stat-bar-fill');
        bars.forEach(bar => {
            bar.style.width = bar.dataset.width;
        });
    }, 100);
}

function getTypeColor(type) {
    const colors = {
        normal: '#A8A878', fire: '#F08030', water: '#6890F0', grass: '#78C850',
        electric: '#F8D030', ice: '#98D8D8', fighting: '#C03028', poison: '#A040A0',
        ground: '#E0C068', flying: '#A890F0', psychic: '#F85888', bug: '#A8B820',
        rock: '#B8A038', ghost: '#705898', dragon: '#7038F8', dark: '#705848', 
        steel: '#B8B8D0', fairy: '#EE99AC'
    };
    return colors[type] || '#ccc';
}

function getStatColor(statValue) {
    const percentage = (statValue / 255) * 100;
    
    if (percentage < 25) {
        return '#ff4444';
    } else if (percentage < 40) {
        return '#ff8844';
    } else if (percentage < 55) {
        return '#ffdd44';
    } else if (percentage < 70) {
        return '#88dd44';
    } else if (percentage < 85) {
        return '#44dd88';
    } else {
        return '#00e5ff';
    }
}

function filterPokemon() {
    const searchTerm = searchInput.value.toLowerCase();
    const selectedType1 = typeFilter1.value;
    const selectedType2 = typeFilter2.value;

    const filtered = allPokemon.filter(pokemon => {
        const matchesName = pokemon.name.toLowerCase().includes(searchTerm);
        const matchesType1 = selectedType1 === 'all' || pokemon.types.includes(selectedType1);
        const matchesType2 = selectedType2 === 'all' || pokemon.types.includes(selectedType2);
        return matchesName && matchesType1 && matchesType2;
    });

    renderPokemon(filtered);
}

closeModalBtn.onclick = () => modal.classList.remove('active');
window.onclick = (e) => { if (e.target === modal) modal.classList.remove('active'); };

searchInput.addEventListener('input', filterPokemon);
typeFilter1.addEventListener('change', filterPokemon);
typeFilter2.addEventListener('change', filterPokemon);

// Initialize
initFilters();
fetchUnovaPokemon();