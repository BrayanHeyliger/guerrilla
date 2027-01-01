// Spanish for the whole game. The UI is written in English; on a Spanish phone every text that reaches the DOM is
// translated here (exact phrase first, then patterns for the ones with numbers or names). Proper names (weapons,
// stages, surfers, HULLBREAKER) stay as they are.
export const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');

// one phrase per line: English|Español
const TABLE = `
INCOMING!|¡AHÍ VIENE!
Bounces, then bursts.|Rebota y explota.
Sticks, then blows up.|Se pega y explota.
Pops on impact.|Explota al tocar.
Chases the nearest rival.|Persigue al rival.
Marks rivals for your team.|Marca rivales.
A wall that stops shots.|Muro que frena disparos.
Sprays all around.|Moja alrededor.
A hidden trap.|Trampa escondida.
A jump point for your team.|Punto de salto.
A mist that slows rivals.|Niebla que frena.
Shake it, then throw.|Agítala y lánzala.
Walks up to rivals.|Camina al rival.
Homes in on rivals.|Busca rivales.
Marks whoever it hits.|Marca al que toca.
Flies out and comes back.|Va y vuelve.
Jump and slam down.|Salta y golpea.
A rain cloud that soaks.|Nube que moja.
Endless bombs for a moment.|Bombas sin límite.
Endless charges for a moment.|Cargas sin límite.
Endless pellets for a moment.|Globos sin límite.
They chase rivals. No water used.|Persiguen rivales.
Endless mist for a moment.|Niebla sin límite.
Hits push you, no damage.|Escudo de burbuja.
Shows every rival.|Muestra a los rivales.
A missile anywhere on the map.|Misil en el mapa.
Long range twisters.|Chorros de largo alcance.
Sound that crosses walls.|Sonido tras paredes.
Become a giant wave.|Conviértete en ola.
Giant bubbles that burst.|Burbujas gigantes.
Fly and fire.|Vuela y dispara.
Charge with a giant stamp.|Embiste con un sello.
Charge it and throw it.|Cárgalo y lánzalo.
Zip around the map.|Cruza el mapa.
A suit with cannons.|Traje con cañones.
Soak Bomb|Globo bomba
Cling Charge|Carga pegajosa
Pop Pellet|Globo relámpago
Skitter Bomb|Rastreador
Echo Orb|Esfera eco
Drip Curtain|Cortina de agua
Twirl Sprinkler|Aspersor
Lurk Mine|Mina oculta
Hop Beacon|Baliza de salto
Murk Bomb|Bomba niebla
Shaker Bomb|Coctelera
Waddle Bomb|Bomba andante
Tide Torpedo|Torpedo
Tracer Bolt|Dardo marcador
Whirl Boomerang|Bumerán
Tidal Slam|Golpe de marea
Water Tempest|Tormenta de agua
Soak Bomb Barrage|Lluvia de globos
Cling Charge Barrage|Lluvia de cargas
Pop Pellet Barrage|Lluvia relámpago
Skitter Bomb Barrage|Lluvia de rastreadores
Murk Bomb Barrage|Lluvia de niebla
Bubble Guard|Escudo burbuja
Deep Sonar|Sonar
Vortex Strike|Remolino
Twister Cannon|Cañón tornado
Howl Box|Altavoz
Rogue Wave|Ola salvaje
Bubble Blower|Pompero
Water Jet|Jet de agua
Mega Stamp|Megasello
Cheer Orb|Esfera de ánimo
Zipline|Tirolina
Crab Rig|Traje cangrejo
Previous weapons|Armas anteriores
More weapons|Más armas
A beach trap|Una trampa de la playa
The clam got you!|¡La almeja te atrapó!
Giant ball!|¡Pelota gigante!
Inflatable shark!|¡Tiburón inflable!
Spinning octopus!|¡Pulpo giratorio!
Crab robot!|¡Cangrejo robot!
Return to the match|Volver a la partida
remaining|restante
Back to the action|Volver a la acción
Soaked you|Te mojaron
TAP TO START|Toca para empezar
PRESS ANY BUTTON|Pulsa un botón
PRESS ANY KEY|Pulsa una tecla
or click to start|o haz clic para empezar
PLAY|Jugar
LOADOUT|Armas
LOCKER|Vestidor
HOW TO PLAY|Cómo jugar
SETTINGS|Ajustes
CREDITS|Créditos
ONLINE|Online
BACK|Volver
Back|Volver
Select|Elegir
SELECT|Elegir
Mode|Modo
MODE|Modo
Close|Cerrar
Cancel|Cancelar
CANCEL|Cancelar
Done|Listo
DONE|Listo
Equip|Equipar
EQUIPPED|Equipada
Resume|Seguir
RESUME|Seguir
Practice|Practicar
PRACTICE|Práctica
BACK TO PRACTICE|Volver a practicar
Your picks are already equipped|Ya llevas lo que elegiste
Try this loadout on a random stage|Pruébalo en un mapa al azar
Swap weapons and subs mid-practice — changes apply straight away|Cambia de arma en la práctica: se aplica al momento
Pick your weapon, sub and special — your surfer shows it off on the right|Elige arma, bomba y especial: tu surfista lo enseña a la derecha
WEAPON|Arma
SURFER|Surfista
SUB|Bomba
SPECIAL|Especial
COLOR|Color
NEW!|¡Nuevo!
◀ ▶ CHANGE|◀ ▶ Cambiar
Ground points to fill the special gauge|Puntos de suelo para llenar el especial
Range|Alcance
Damage|Daño
Fire rate|Cadencia
Mobility|Movilidad
Area|Área
Shooter|Pistola
Roller|Rodillo
Charger|Carga
Blaster|Cañón
Duo|Dúo
Bucket|Cubo
Hydrant|Hidrante
Spinner|Giratoria
Pistols|Pistolas
Brush|Brocha
Brolly|Paraguas
Bow|Arco
Cutlass|Sable
Mitts|Guantes
Classic|Clásico
Coral|Coral
Mint|Menta
Lavender|Lavanda
Lemon|Limón
Midnight|Noche
Gold|Oro
Ice|Hielo
SURFERS|Surfistas
COSTUMES|Trajes
COSTUME|Traje
OUTFIT|Ropa
HOODS|Gorros
HOOD|Gorro
CASCOS|Cascos
Motorbike|Moto
Racing|Carreras
Little Ears|Orejitas
Bubble Visor|Burbuja
Dome|Domo
Hard Hat|Constructor
Propeller|Hélice
Kitty|Gatito
Frog|Rana
Penguin|Pingüino
Panda|Panda
Pumpkin|Calabaza
Football|Fútbol
Dinosaur|Dinosaurio
Viking|Vikingo
Alien|Alien
Punk|Punk
Deep Diver|Buzo
Rocket|Cohete
Unicorn|Unicornio
Disco|Disco
Dragon|Dragón
Crab Pro|Cangrejo Pro
Beach Shark|Tiburón playero
Beach Crab|Cangrejo playero
Scallop|Concha
Beach Doughnut|Dona playera
Mango|Mango
Beach Melon|Sandía playera
Little Sun|Solecito
Baseball Cap|Gorra
Wool Hat|Gorro de lana
Straw Hat|De paja
Cowboy Hat|Vaquero
Sailor Hat|Marinero
Party Hat|Fiesta
Flower Crown|Flores
Propeller Cap|Hélice
Pirate Hat|Pirata
Top Hat|De copa
Royal Crown|Corona
Sun Visor|Visera
Beret|Boina
Bandana|Pañuelo
Headset|Audífonos
Cat Ears|Orejas de gato
Froggy Hat|Ranita
Pineapple Hat|Piñita
Shell Tiara|Concha
Swim Goggles|Gafas de nado
Dive Mask|Buceo
Surf Shades|Gafas surf
Snorkel|Snorkel
Star Shades|Estrella
Round Specs|Redondos
Sunglasses|De sol
Square Specs|Cuadrados
Aviators|Aviador
Cat-Eye Shades|Ojo de gato
Heart Shades|Corazón
3D Glasses|Cine 3D
Shutter Shades|Persiana
Pufferfish|Pez Globo
Conch|Caracola
Claw|Pinza
Walrus|Morsa
Sperm Whale|Cachalote
Hammerhead|Martillo
HELMETS|Cascos
HATS|Gorros
MASKS|Máscaras
HELMET|Casco
HAT|Gorro
MASK|Máscara
No helmet|Sin casco
No hat|Sin gorro
No mask|Sin máscara
GORROS|Gorros
GORRO|Gorro
CASCO|Casco
Sin casco|Sin casco
TOP|Camiseta
SHOES|Zapatos
BOTTOMS|Pantalón
SHORTS & PANTS|Pantalones
HAIRSTYLE|Peinado
HAIR COLOUR|Color de pelo
HEADGEAR|Sombreros
EYES|Ojos
BROWS|Cejas
SKIN TONE|Piel
NAME|Nombre
WEARING|Llevas
SHUFFLE|Al azar
Your surfer|Tu surfista
Nothing|Nada
More|Más
The one you have now.|El que tienes ahora.
You are wearing it.|Lo llevas puesto.
This is how it looks on you.|Así te queda puesto.
Shuffle|Al azar
Wear|Poner
Tabs|Pestañas
Saves automatically|Se guarda solo
Changes save automatically|Los cambios se guardan solos
Changes apply instantly|Los cambios se aplican al momento
DRAG TO SPIN|Arrastra para girar
SPIN|Girar
Choose your surfer|Elige tu surfista
CHOOSE YOUR SURFER|Elige tu surfista
CHOOSE YOUR WEAPON|Elige tu arma
NEED|Faltan
MORE|más
BUY|Comprar
Win matches to earn more coins|Gana partidas para ganar monedas
SOAK WAR|Guerra de agua
ZONE CONTROL|Control de zona
TIDE WAR|Guerra de marea
BOSS BATTLE|Jefe final
BOSS|Jefe
Soak War · 4 vs 4|Guerra de agua · 4 contra 4
Zone Control · 4 vs 4|Control de zona · 4 contra 4
Tide War · 4 vs 4|Guerra de marea · 4 contra 4
Boss Battle · co-op|Jefe final · en equipo
Soak the most ground before the clock runs out.|Moja más suelo antes de que acabe el tiempo.
Hold the live zone to count down from 100 — first to 0 wins.|Aguanta la zona para bajar de 100: gana quien llegue a 0.
Push the wave into the rival sand castle.|Empuja la ola hasta el castillo rival.
Two teams of four, one harbour. Soak the most ground before the whistle.|Dos equipos de cuatro. Moja más suelo antes del silbato.
Take the live zone and hold it: your count ticks down from 100. The zone moves, so keep up!|Toma la zona y aguántala: tu cuenta baja desde 100. ¡La zona se mueve!
Shoot the giant wave to push it. Flood the rival sand castle to win!|Dispara a la ola gigante para empujarla. ¡Inunda el castillo rival!
CO-OP|En equipo
VS BOTS|Contra bots
RANKED RULES|Reglas de ranking
ROTATING ZONES|Zonas que cambian
NEW WAVE|Ola nueva
SQUAD OF 8|Equipo de 8
1 BOSS|1 jefe
PUBLIC BETA|Beta
Choose a mode · you and the bots|Elige un modo · tú y los bots
LAYOUT|Mapa
TIME OF DAY|Momento del día
DIFFICULTY|Dificultad
BOT SKILL|Nivel de los bots
MATCH LENGTH|Duración
+ OVERTIME|+ prórroga
START!|¡Empezar!
READY|Listo
READY!|¡Listo!
READY?|¿Listos?
STAGES|Mapas
STAGE|Mapa
Stage|Mapa
Day · Dusk|Día · Atardecer
DAY|Día
DUSK|Atardecer
NIGHT|Noche
Bright sun, crisp shadows.|Sol fuerte y sombras marcadas.
Full moon, lit windows, a silver sea.|Luna llena, ventanas encendidas y mar de plata.
Low sun, long shadows, harbour lights.|Sol bajo, sombras largas y luces del puerto.
Chill|Fácil
Normal|Normal
SPLASH!|¡AL AGUA!
SEE YOU IN THE WAVES!|¡NOS VEMOS EN EL AGUA!
Beach Rookie|Novato de playa
SKY HOPS|SALTOS AL CIELO
Fierce|Difícil
Relaxed bots with shaky aim. Great for learning the ropes.|Bots tranquilos y con mala puntería. Ideal para aprender.
Balanced bots that push ground and fight back.|Bots equilibrados que avanzan y se defienden.
Sharp, aggressive bots that punish mistakes. Bring your A-game.|Bots listos y agresivos que castigan los errores.
A sleepier crab: less HP, softer hits and longer breathers between attacks.|Cangrejo dormilón: menos vida, golpes suaves y más pausas.
The full HULLBREAKER. Dodge the tells, punish the openings.|El HULLBREAKER completo. Esquiva y ataca cuando se abra.
Tougher shell, harder hits, relentless pace. Bring the whole squad.|Caparazón duro, golpes fuertes y sin descanso.
Controls|Controles
CONTROLS|Controles
Video|Imagen
Audio|Sonido
Gameplay|Juego
Look speed|Velocidad de cámara
How far the camera turns when you drag your thumb.|Cuánto gira la cámara al arrastrar el dedo.
Auto-fire|Disparo automático
First-person view|Vista en primera persona
See through your character eyes. The sight button aims.|Ves por los ojos de tu personaje. El botón de mira apunta.
Press V to swap views. Press X to aim.|Pulsa V para cambiar de vista y X para apuntar.
Shoots by itself when a rival is in your sights. You can still press the water button any time.|Dispara solo al tener un rival en la mira. El botón de agua sigue funcionando.
Aim assist|Ayuda para apuntar
Gently slows and steers your aim onto nearby rivals.|Frena y guía la mira hacia rivales cercanos.
Invert vertical look|Invertir cámara vertical
Drag up to look down.|Arrastra arriba para mirar abajo.
Every button in one place.|Todos los botones juntos.
Mouse sensitivity|Sensibilidad del ratón
How far the camera turns for each bit of mouse movement.|Cuánto gira la cámara al mover el ratón.
Controller sensitivity|Sensibilidad del mando
Camera turn speed with the right stick.|Velocidad de cámara con la palanca derecha.
Push up to look down, like a flight stick.|Empuja arriba para mirar abajo.
Aim assist (controller)|Ayuda para apuntar (mando)
Gently slows and steers your aim onto nearby rivals when you play with a controller.|Frena y guía la mira hacia rivales cuando juegas con mando.
Aim assist for mouse|Ayuda para apuntar con ratón
Also apply a lighter aim assist when aiming with a mouse. Off by default.|Ayuda suave también con ratón. Apagada por defecto.
Controls reference|Lista de controles
Every keyboard, mouse and controller binding in one place.|Todas las teclas y botones en un sitio.
Graphics quality|Calidad gráfica
Low|Baja
Med|Media
High|Alta
Ultra|Ultra
Resolution scale, shadow detail, anti-aliasing and particle counts.|Resolución, sombras, suavizado y partículas.
Field of view|Campo de visión
Wider shows more of the ground around you.|Más ancho enseña más suelo alrededor.
Shadows|Sombras
Soft sun shadows. Turn off for extra speed on older machines.|Sombras suaves. Apágalas para ir más rápido.
Bloom glow|Brillo
A soft glow around bright water and specials.|Brillo suave en el agua y los especiales.
Weather|Clima
Mix|Variado
Cloudy|Nublado
Rain|Lluvia
Sky for each match. Mix rolls a new one every match: mostly sunny, sometimes cloudy or rainy. Looks only, the game plays the same.|Cielo de cada partida. Variado cambia cada vez. Solo cambia el aspecto.
Show FPS counter|Mostrar FPS
Displays frames per second in the corner during matches.|Muestra los cuadros por segundo en una esquina.
Frame rate limit|Límite de cuadros
Max.|Máx.
Max follows your display (up to 120 Hz on ProMotion Macs). A 60 cap gives steadier pacing and longer battery life.|Máx. sigue tu pantalla. Con 60 va más estable y gasta menos batería.
Fullscreen|Pantalla completa
Fill the whole display. Also ⌃⌘F or F11.|Ocupa toda la pantalla.
Master volume|Volumen general
Overall loudness of everything.|Volumen de todo.
Music|Música
Menu and battle soundtrack.|Música de menús y partidas.
Sound effects|Efectos
Weapons, soaks, voices and menu sounds.|Armas, agua, voces y menús.
Camera shake|Temblor de cámara
Screen shake from explosions, slams and hits.|La pantalla tiembla con explosiones y golpes.
Vibration|Vibración
Vibration on your phone and controller rumble for hits and soaks. 0 turns it off.|Vibra el teléfono y el mando. En 0 se apaga.
Colorblind-safe water|Agua para daltónicos
Always use high-contrast yellow vs. blue team water.|Usa siempre agua amarilla contra azul.
Minimap|Minimapa
Show the ground minimap in the corner during matches.|Enseña el minimapa en la partida.
Default bot skill|Nivel de bots por defecto
Starting difficulty for new matches.|Dificultad inicial de las partidas.
Default match length|Duración por defecto
Credits|Créditos
The kids and code behind WATER RUMBLE|Los personajes y el código del juego.
Privacy|Privacidad
What the game saves, and where.|Qué guarda el juego y dónde.
How long each Soak War lasts.|Cuánto dura cada Guerra de agua.
Look speed, invert, aim assist and the full control reference.|Cámara, ayuda para apuntar y lista de controles.
Quality tier, field of view and screen effects.|Calidad, campo de visión y efectos.
Master, music and sound-effect levels.|Volumen general, música y efectos.
Shake, vibration, colour-safe water, minimap and match defaults.|Temblor, vibración, daltonismo, minimapa y partidas.
Default|Normal
OFF|No
ON|Sí
VIEW|Ver
RESET TO DEFAULTS|Restablecer todo
PRESS AGAIN TO CONFIRM|Toca otra vez para confirmar
Saved!|¡Guardado!
Adjust|Ajustar
Reset|Restablecer
Restore every setting to its original value.|Devuelve cada ajuste a su valor original.
Move|Moverse
Aim|Apuntar
Fire|Disparar
Surf / dive|Surf / bucear
Jump|Saltar
Aim bomb · release to throw|Apunta la bomba · suelta para lanzar
Team cheer|Animar
Map|Mapa
Pause|Pausa
Left thumb, anywhere|Pulgar izquierdo, donde sea
Look|Cámara
Drag on the right side|Arrastra en la derecha
Shoot water|Disparar agua
Big drop button · drag it to aim|Botón de la gota · arrástralo para apuntar
Board button, hold|Botón de la tabla, mantén
Arrows button|Botón de las flechas
Bomb|Bomba
Hold to aim, let go to throw|Mantén para apuntar, suelta para lanzar
Big wave|Gran ola
Glows gold when it is ready|Brilla en oro cuando está lista
Top right · tap a teammate to jump|Arriba a la derecha · toca a un compañero para saltar
· release to throw|· suelta para lanzar
· drop form|· en forma de gota
Soak the ground|Moja el suelo
Soak the ground in your team’s color. When time runs out, the team with the most ground wins.|Moja el suelo con el color de tu equipo. Al acabar el tiempo, gana quien tenga más suelo.
Dive to refill|Bucea para recargar
Hold SURF on your own water: you become a drop, move fast, hide and refill your tank.|Mantén SURF en tu agua: te haces gota, vas rápido, te escondes y recargas.
Surf over the rest|Surfea lo demás
Hold SURF anywhere else and your propulsor carries you, over gaps too. Jump and hold SURF to dive into the floor as a shark. 4 seconds, then it recharges.|Mantén SURF en otro suelo y el propulsor te lleva, también sobre los huecos. Salta y mantén SURF para meterte en el piso como tiburón. Dura 4 segundos y se recarga.
Climb soaked walls|Sube paredes mojadas
Soak a wall, then glide straight up it as a drop to reach high ground.|Moja una pared y súbela en forma de gota.
Take the zone|Toma la zona
Soak 80% of the live zone to take it. Soak 40% of a zone they hold to knock it back to neutral.|Moja el 80% de la zona para tomarla. Con el 40% de la suya queda neutral.
Count down from 100|Baja desde 100
Hold the zone and your count ticks down — 1 a second at the centre. First to 0, or lowest count at time up, wins.|Aguanta la zona y tu cuenta baja. Gana quien llegue a 0 o tenga menos al final.
Zones rotate|Las zonas cambian
Every 30–60 s the live zone swaps between the centre and a side zone: 1 point per 2 s on your half, per ½ s on theirs.|Cada 30 a 60 segundos la zona cambia entre el centro y un lado. En su lado puntúas más rápido.
Don’t lose it|No la pierdas
If they take the zone from you, ¾ of what you counted since you took it becomes a penalty: your count won’t move until you count it off.|Si te quitan la zona, ¾ de lo contado es castigo: hay que descontarlo antes de seguir.
Specials charge fast|El especial carga rápido
while the other team holds the zone — use them to break in.|mientras el rival tiene la zona: úsalo para entrar.
Overtime:|Prórroga:
at time up, the team behind plays on while it holds the zone.|al acabar el tiempo, quien va perdiendo sigue mientras tenga la zona.
Push the wave|Empuja la ola
Shoot water into the giant wave from your side to push it toward their castle.|Dispara agua a la ola desde tu lado para empujarla hacia su castillo.
Flood their castle|Inunda su castillo
Get the wave all the way to the rival sand castle and you win right away.|Lleva la ola hasta el castillo rival y ganas al momento.
Three minutes|Tres minutos
At time up, the team with the wave closer to the rival castle wins.|Al acabar el tiempo, gana quien tenga la ola más cerca del castillo rival.
Push together|Empujen juntos
The more water hits the wave, the harder it moves. Cover your teammates while they push.|Cuanta más agua recibe la ola, más fuerte avanza. Cubre a tu equipo.
Squad of 8|Equipo de 8
Your whole squad against HULLBREAKER, a giant crab in a rusty container.|Todo tu equipo contra HULLBREAKER, un cangrejo gigante en un contenedor.
Hit the weak points|Dale en los puntos débiles
Its glowing eyes, and the belly once the shell cracks, take far more damage.|Los ojos brillantes, y la panza cuando se rompe el caparazón, reciben mucho más daño.
Three phases|Tres fases
As it loses health it roars, gets nastier and sends crablets. Pop them fast.|Al perder vida ruge, ataca peor y suelta cangrejitos. Elimínalos rápido.
Beat the clock|Contra el reloj
Sink it before time runs out, or it gets away.|Húndelo antes de que acabe el tiempo o se escapa.
KEYBOARD & MOUSE|Teclado y ratón
CONTROLLER|Mando
Switch|Cambiar
Rules · Controls|Reglas · Controles
An original 4 v 4 ground-war shooter.|Un juego original de batallas de agua 4 contra 4.
Open source|Código abierto
Made with|Hecho con
Rendering|Gráficos
Typography|Tipografía
Starring the kids|Con los chicos
Special thanks|Gracias
Everyone who ever made a splash|A todos los que alguna vez salpicaron
Every bot that got soaked in testing|A cada bot mojado en las pruebas
And you, for playing|Y a ti, por jugar
Hold to speed up|Mantén para ir más rápido
Pick a stage and the time of day|Elige mapa y momento del día
4 v 4 against bots|4 contra 4 contra bots
your squad of 8 vs HULLBREAKER|tu equipo de 8 contra HULLBREAKER
5:00 + overtime|5:00 + prórroga
You left the room|Saliste de la sala
LEAVE|Salir
Bot|Bot
BOT|Bot
You|Tú
YOU|Tú
NO MATCH|Sin partida
GET READY|Prepárate
FINDING SURFERS|Buscando jugadores
GO!|¡Ya!
GO|Ya
Quick match|Partida rápida
YOU HOST|Tú organizas
CREATE A ROOM|Crear sala
Pick the stage, share the code, start when everyone’s ready.|Elige mapa, comparte el código y empieza cuando estén listos.
PASTE|Pegar
JOIN|Entrar
JOIN A ROOM|Entrar a una sala
GOT A CODE?|¿Tienes un código?
Create or join|Crea o entra
Share the code|Comparte el código
Ready up & surf!|¡Listos y a surfear!
LV|Niv.
YOUR SPLASHTAG|Tu apodo
EMOTE|Gesto
Emote|Gesto
TEAM|Equipo
Team|Equipo
OPEN|Libre
Ready|Listo
Copy code|Copiar código
COPY|Copiar
COPIED!|¡Copiado!
COPIED|Copiado
ROOM CODE|Código de sala
SQUAD|Equipo
PICKED BY|Elegido por
YOU’RE THE HOST|Tú organizas
TIME|Tiempo
LENGTH|Duración
WATER|Agua
FILL WITH BOTS|Rellenar con bots
AUTO|Auto
everyone vs the boss|todos contra el jefe
ONLINE ONLY|Solo online
NO BOTS|Sin bots
No bots on this stage|Sin bots en este mapa
LEAVE ROOM?|¿Salir de la sala?
LEAVE ROOM|Salir de la sala
STAY|Quedarme
HOST|Anfitrión
BACK TO THE MATCH|Volver a la partida
QUIT MATCH|Abandonar partida
QUIT MATCH?|¿Abandonar la partida?
KEEP PLAYING|Seguir jugando
QUIT|Salir
MENU|Menú
MAIN MENU|Menú principal
PAUSED|En pausa
MATCH STILL ON|La partida sigue
CHANGE LOADOUT|Cambiar armas
RESET STAGE|Limpiar mapa
NEW STAGE|Otro mapa
END PRACTICE|Terminar práctica
No enemies · no clock|Sin rivales ni reloj
YOUR LOADOUT|Tu equipo
QUICK CONTROLS|Controles
Reset stage|Limpiar mapa
CENTRE ZONE|Zona central
CENTRE|Centro
YOUR SIDE|Tu lado
ENEMY SIDE|Lado rival
NEUTRAL|Neutral
GROUND|Suelo
SOAKS|Mojados
SOAKED|Mojado
SOAKED!|¡Empapado!
SOAKED BY|Te mojó
Tap twice to come back|Toca dos veces para volver
Press Space twice to come back|Pulsa dos veces Espacio para volver
YOUR MATCH|Tu partida
YOUR TEAM|Tu equipo
RIVALS|Rivales
OT|Prórroga
OVERTIME|Prórroga
OVERTIME!|¡Prórroga!
VICTORY!|¡Victoria!
DEFEAT|Derrota
MATCH SUMMARY|Resumen de la partida
VICTORY|Victoria
Squad|Equipo
Level|Nivel
IT GOT AWAY|Se escapó
YOUR MEDALS|Tus medallas
COUNT TO ZERO|Cuenta a cero
SUNK!|¡Hundido!
SUNK IT|Hundido
ESCAPED|Escapó
CLEAR TIME|Tiempo
TIME UP|Tiempo
WIN|Victoria
Ground soaked|Suelo mojado
Soaks|Mojados
Times soaked|Veces mojado
SQUAD · 5–8|Equipo · 5–8
SQUAD · TOP 4|Equipo · mejores 4
Damage to the boss|Daño al jefe
DAMAGE|Daño
Weak-point hits|Golpes débiles
Soaks (crablets)|Cangrejitos
LEVEL UP!|¡Subes de nivel!
WIN BONUS|Bono de victoria
MATCH|Partida
SPLASH|Salpicón
BACK TO THE ROOM IN|A la sala en
TO THE ROOM|A la sala
REMATCH|Revancha
Everyone comes with you|Todos vienen contigo
You’ll head back to the main menu. Your friends stay in the room.|Vuelves al menú. Tus amigos siguen en la sala.
Skip · Select|Saltar · Elegir
Skip|Saltar
HEADING BACK|Volviendo
CONTINUE|Seguir
TRY IT|Probar
LATER|Luego
Mixing the water…|Preparando el agua…
Mixing water…|Preparando el agua…
Building the plaza…|Montando la plaza…
Filling the harbor…|Llenando el puerto…
Teaching drops to swim…|Enseñando a nadar…
Filling the drops…|Llenando las gotas…
Warming up…|Calentando…
Ready!|¡Listo!
DOUBLE SOAK!|¡Doble mojado!
TRIPLE SOAK!|¡Triple mojado!
QUAD SOAK!|¡Cuádruple mojado!
Fell in the sea|Caíste al mar
Fell off the stage|Te caíste del mapa
Out of bounds|Fuera del mapa
Knocked into the sea|Te tiraron al mar
ZONE SHIFT IN|La zona cambia en
TRACKED|Te ven
POISONED|Envenenado
LOW WATER|Poca agua
CAN’T USE|No disponible
MAP|Mapa
WAVE JUMP|Salto de ola
Base|Base
Pick a landing spot|Elige dónde caer
GO!|¡Vamos!
1 minute left!|¡Queda 1 minuto!
TIME'S UP!|¡Tiempo!
SPECIAL!|¡Especial!
KNOCKOUT!|¡Nocaut!
KNOCKOUT|Nocaut
RESPAWN|Vuelves en
Hold [TAB] to plan a Wave Jump|Mantén [TAB] para el salto de ola
IT'S A TIE!|¡Empate!
JUDGING|Contando
WIPEOUT!|¡Revolcón!
PHOTO FINISH|Final de foto
LANDSLIDE|Paliza
The whole team is soaked|Todo el equipo está mojado
FIRST SOAK!|¡Primer mojado!
REVENGE!|¡Venganza!
SHUTDOWN!|¡Frenado!
ASSIST|Ayuda
YOUR SQUAD|Tu equipo
VS|VS
WE'VE GOT CONTROL!|¡La zona es nuestra!
THEY'VE GOT CONTROL!|¡Ellos tienen la zona!
WE LOST CONTROL!|¡Perdimos la zona!
THEY LOST CONTROL!|¡Ellos la perdieron!
WE COUNT IT OFF FIRST|Primero descontamos
THEY COUNT IT OFF FIRST|Primero descuentan ellos
FINAL 30 — CENTRE ONLY|Últimos 30: solo el centro
COUNT LEFT|Faltan
OVERTIME COMEBACK!|¡Remontada en la prórroga!
RETAKEN IN OVERTIME|Recuperada en la prórroga
HELD ON THROUGH OVERTIME|Aguantaron la prórroga
OVERTIME LIMIT|Límite de prórroga
FINAL COUNT|Cuenta final
FREE|Libre
VORTEX STRIKE|Golpe remolino
BUSY|Ocupado
Knocked out|Nocaut
Time's up|Se acabó el tiempo
Comeback in overtime!|¡Remontada en la prórroga!
Overtaken in overtime|Te pasaron en la prórroga
Held on in overtime|Aguantaste la prórroga
Stopped in overtime|Frenado en la prórroga
Pushed off the zone in overtime|Te sacaron de la zona
Won at the overtime limit|Ganado al límite
Lost at the overtime limit|Perdido al límite
TRIPLE SPLASH|Triple disparo
BUBBLE SHIELD|Escudo burbuja
LIFE RING!|¡Salvavidas!
BIG WAVE!|¡Ola gigante!
GIANT BUCKET!|¡Cubo gigante!
Giant bucket|Cubo gigante
Get out from under it|Sal de debajo
It falls in your colour|Cae de tu color
Run: it is theirs|Corre: es del rival
Surf it or jump over it|Súrfala o sáltala
NICE RIDE!|¡Buena ola!
Speed up for 5 seconds|Más rápido 5 segundos
Jump next time|La próxima, salta
PHASE 2!|¡Fase 2!
Crablets incoming — pop them fast!|¡Vienen cangrejitos! Elimínalos
SHELL CRACKED!|¡Caparazón roto!
Final phase · hit the glowing belly!|Fase final · dale a la panza
PHASE|Fase
HP|Vida
ENRAGED|Furioso
OPEN!|¡Abierto!
IMMUNE|Inmune
It’s OPEN — unload on it!|¡Se abrió! Dale todo
Shell cracked — hit the glowing belly!|Dale a la panza que brilla
Shoot HULLBREAKER — its glowing eyes take extra damage!|Dispara a los ojos brillantes: hacen más daño
CRIT!|¡Crítico!
HULLBREAKER GOT AWAY…|HULLBREAKER se escapó…
Low water! Hold SHIFT in your water to refill|¡Poca agua! Bucea en tu agua para recargar
Special ready! Press F|¡Especial listo!
Hold SHIFT to swim in your water and refill|Bucea en tu agua para recargar
Soak the zone and hold it to count down!|Moja la zona y aguántala
Spray HULLBREAKER before time runs out!|¡Moja a HULLBREAKER antes de que acabe el tiempo!
Shoot the wave to flood their castle!|¡Dispara a la ola para inundar su castillo!
Soak the ground — most ground wins!|¡Moja el suelo: gana quien moje más!
A teammate is charging a Cheer Orb — press C to cheer it on!|Un compañero carga una esfera: ¡anímalo!
ZONE WATER|Agua en zona
INTRODUCING|Llega
THE MULTIPLAYER|El multijugador
EXPANSION|Nueva expansión
What’s new|Novedades
Rapid-fire all-rounder. Sprays a steady stream of water blobs.|Rápida y equilibrada. Lanza un chorro continuo.
Roll out wide stripes of ground. Flick for a crushing splash.|Moja franjas anchas. Sacúdelo para un gran salpicón.
Hold to charge, release for a long piercing line. Full charge soaks.|Mantén para cargar y suelta. Carga llena empapa.
Slow shots that burst mid-air. Direct hits soak instantly.|Disparos lentos que explotan en el aire. Directo empapa.
A shark with a mouthful of water.|Un tiburón con la boca llena de agua.
Twin tusk barrels. Hold the trigger and it speeds up.|Dos colmillos como cañones. Si no sueltas, dispara más rápido.
Big, slow water shots that cover a wide patch. Three hits soak.|Chorros grandes y lentos que mojan mucho. Con tres, empapa.
A long rifle that fires three precise shots at a time.|Rifle largo que dispara tres tiros precisos a la vez.
The crab blaster. Sprays a steady stream of water blobs.|La pistola cangrejo. Lanza un chorro continuo.
Hops along and spits a steady stream.|Salta y escupe un chorro continuo.
A coconut with a straw and plenty of juice.|Un coco con pajita y mucho jugo.
A starfish that sprays from the middle.|Una estrella de mar que dispara por el centro.
Puffed up and full of water.|Inflado y lleno de agua.
The sea shell that shoots the sea.|La caracola que dispara el mar.
None|Ninguno
Keep pushing!|¡Sigue empujando!
Shoot the wave!|¡Dispara a la ola!
Shoot the wave to push it back!|¡Dispara a la ola para devolverla!
Hold the MAP button to plan a Wave Jump|Mantén el botón del mapa para el salto de ola
Special ready! Press the WAVE button|¡Especial listo! Toca el botón de la ola
Low water! Hold the SURF button in your water to refill|¡Poca agua! Mantén SURF en tu agua para recargar
Hold the SURF button to swim in your water and refill|Mantén SURF para bucear en tu agua y recargar
A teammate is charging a Cheer Orb — press the HORN button to cheer it on!|Un compañero carga una esfera: ¡anímalo!
Practice · L to change loadout · ESC for the practice menu|Práctica
Tap a teammate to Wave Jump · tap the map button to close|Toca a un compañero para saltar · cierra con el mapa
PLAN YOUR WAVE JUMP|Elige tu salto de ola
Plan a jump to a teammate|Planear salto a un compañero
Wave Jump to a teammate|Saltar hacia un compañero
STAGE MAP|Mapa
BASE|Base
BEACON|Baliza
ON RESPAWN|Al volver
Lagoon|Laguna
Deep Sea|Mar azul
Ocean|Océano
Turquoise|Turquesa
Violet|Violeta
Sea|Mar
Beacons|Balizas
Sign in to Game Center to play online|Inicia sesión en Game Center para jugar online
Game Center is not available|Game Center no está disponible
Nobody joined — try again|No entró nadie: inténtalo otra vez
Everyone needs the same version — update the app|Todos necesitan la misma versión: actualiza la app
Everyone left the match|Todos salieron de la partida
Could not find a match|No se encontró partida
Disconnected|Desconectado
Own|El suyo
Just Shorts|Solo pantalón
Vampire|Vampiro
Skeleton|Esqueleto
Goth Punk|Punk gótico
Santa|Santa
Elf|Elfo
Sweater|Suéter
Firefighter|Bombero
Lifeguard|Salvavidas
Pirate|Pirata
Astronaut|Astronauta
Clown|Payaso
Hawaiian|Hawaiano
Ninja|Ninja
Wetsuit|Traje de buzo
Dino PJs|Pijama dino
Superhero|Superhéroe
Police|Policía
Chef|Chef
Doctor|Doctor
Builder|Obrero
Pilot|Piloto
Robot|Robot
Bee|Abeja
King|Rey
Fish|Pez
Footballer|Futbolista
Neon|Neón
Spritzer|Rociador
Swell Roller|Rodillo Ola
Glint Charger|Destello
Popper Blaster|Cañón Globo
Bilge Bucket|Cubo Marino
Squall Spinner|Molinillo
Twinfire Pistols|Pistolas Gemelas
Swish Brush|Cepillo Chapoteo
Canopy Brolly|Sombrilla
Tideline Bow|Arco Marea
Brine Cutlass|Sable de Mar
Sponge Mitts|Guantes Esponja
Twinfin Duo|Dúo Aletas
Tidebucket Heaver|Gran Balde
Gyre Hydrant|Hidrante
Candy Stripes|Rayas dulces
Tartan Shorts|Cuadros
Hibiscus|Hibisco
Camo Shorts|Camuflaje
Checkers|Ajedrez
Denim Shorts|Vaquero corto
Jeans|Vaqueros
Cargo Pants|Cargo
Joggers|Jogger
Goth Tartan|Cuadros góticos
Stripey Legs|Rayado
Capris|Pirata corto
White Tank|Camiseta blanca
Sailor Stripes|Marinero
Sun Guard|Protector solar
Night Tank|Camiseta noche
Coral Stripes|Rayas coral
Palm Tee|Palmera
Lilac Tank|Camiseta lila
White|Blanco
Black|Negro
Red|Rojo
Yellow|Amarillo
Aqua|Aguamarina
Pink|Rosa
Lime|Lima
Snapback|Gorra
Beanie|Gorro
Bucket Hat|Gorro de pescador
Aqua Guard|Aguamarina
Sunset Trunks|Atardecer
Lime Rider|Lima
Banana Boardie|Plátano
Pink Splash|Rosa
Violet Wave|Violeta
Mango Surf|Mango
Mint Tide|Menta
Blue Barrel|Azul
Flamingo Fit|Flamenco
Bold|Gruesas
Arched|Arqueadas
Straight|Rectas
Shark|Tiburón
Starfish|Estrella
Crab|Cangrejo
Strawberry|Fresa
Turtle|Tortuga
Orange|Naranja
Kiwi|Kiwi
Grape|Uva
Avocado|Aguacate
Seashell|Caracola
Doughnut|Dona
Watermelon|Sandía
Pineapple|Piña
Coconut|Coco
Ice Cream|Helado
Sun|Sol
Cloud|Nube
Popsicle|Paleta
GUN|Arma
Shark hood, first in the water.|Gorro de tiburón, primero al agua.
Starfish hood, always shining.|Gorro de estrella, siempre brilla.
Crab hood, side-steps every shot.|Gorro de cangrejo, esquiva todo.
Strawberry hood, big smile.|Gorro de fresa, gran sonrisa.
Sea-turtle hood, slow and sure.|Gorro de tortuga, lento pero seguro.
Orange hood, full of sunshine.|Gorro de naranja, lleno de sol.
Kiwi hood, fuzzy and fast.|Gorro de kiwi, suave y rápido.
Grape hood, sharp aim.|Gorro de uva, buena puntería.
Avocado hood, calm under fire.|Gorro de aguacate, nada lo altera.
Seashell hood, hears every wave.|Gorro de caracola, oye cada ola.
Doughnut hood, sweet but sneaky.|Gorro de dona, dulce y astuto.
Mango hood, calm aim.|Gorro de mango, apunta con calma.
Fresh slice, seeds and all.|Tajada fresca con semillas.
Spiky crown, sweet inside.|Corona de picos, dulce por dentro.
Straw in, umbrella up.|Con pajita y sombrilla.
Strawberry sauce and sprinkles.|Salsa de fresa y chispas.
Shades on, always sunny.|Con gafas, siempre soleado.
Soft, puffy, never dry.|Suave y esponjoso, nunca seco.
Three flavours, one bite missing.|Tres sabores y un mordisco.
A little sour, very fresh.|Un poco ácido, muy fresco.
Curly puff, eyes on the waves.|Rizos arriba y ojos en las olas.
First in the water.|Siempre al agua antes que nadie.
Always shining.|Siempre brillando.
Side-steps every shot.|Esquiva cada disparo.
Big smile.|Gran sonrisa.
Slow and sure.|Sin prisa y sin fallar.
Full of sunshine.|Pura luz.
Fuzzy and fast.|Peludo y veloz.
Sharp aim.|Puntería fina.
Calm under fire.|Nada de nervios.
Hears every wave.|Oye cada ola.
Sweet but sneaky.|Dulce, pero con maña.
Calm aim.|Apunta con calma.
Fresh as a summer slice.|Frescura de verano.
Tough outside, sweet inside.|Dura por fuera, dulce por dentro.
Always on holiday.|Siempre de vacaciones.
Keeps it cool.|No pierde la calma.
Always sunny.|Siempre con sol.
Never dry.|Nunca se seca.
Full of surprises.|Llena de sorpresas.
The leader.|La líder.
Strong and kind.|Fuerte y bonachón.
Always curious.|Siempre curiosa.
Up to something.|Algo está tramando.
Pure joy.|Pura alegría.
Plays to win.|Juega a ganar.
The artist.|La artista.
Still half asleep.|Todavía medio dormido.
Makes everyone laugh.|Hace reír a todos.
Never backs down.|Nunca se rinde.
Looking good.|Siempre con estilo.
Quiet, big heart.|Callada, de gran corazón.
Sunny|Soleado
of mouse travel per 360° turn|de ratón por cada vuelta
up to 8 kids|hasta 8 jugadores
Private rooms|Salas privadas
4 v 4|4 contra 4
a water-gun war|guerra de pistolas de agua
· a water-gun war|· guerra de pistolas de agua
Room codes are 5 letters & numbers|El código son 5 letras y números
No O or 0 in room codes — try the letter next to it|Sin O ni 0: prueba la letra de al lado
No I or 1 in room codes|Sin I ni 1 en los códigos
Room codes never use W, A, S or D|Los códigos no usan W, A, S ni D
Letters and numbers only|Solo letras y números
Type|Escribir
Letter|Letra
Clear|Borrar
Friends join from|Tus amigos entran desde
ONLINE › JOIN A ROOM|Online › Entrar a una sala
the host|el anfitrión
Let the host know you’re set|Avisa que estás listo
Getting ready…|Preparando…
Share the code to fill the room|Comparte el código para llenar la sala
Everyone’s ready — start when you like!|¡Todos listos! Empieza cuando quieras
Nobody to play against yet!|Todavía no hay rivales
Everyone’s ready — let’s surf!|¡Todos listos, a surfear!
Press again to cancel|Toca otra vez para cancelar
Not ready to start yet|Todavía no se puede empezar
Just you and the bots|Tú y los bots
Aim bomb|Apuntar bomba
hold|mantén
of|de
LEFT|Se fue
Chill bots|Bots fáciles
Fresh bots|Bots normales
Fierce bots|Bots difíciles
GROUND KING|Rey del suelo
TOP SOAKER|Gran mojador
UNTOUCHABLE|Intocable
SURVIVOR|Superviviente
PURE PAINTER|Solo agua
HEAVY HITTER|Golpe fuerte
SHELL CRACKER|Rompecaparazón
BROOD BUSTER|Caza cangrejitos
UNSINKABLE|Insumergible
CLEANUP CREW|Limpieza
Best all-round score on the winning team|Mejor del equipo ganador
Most ground soaked in the match|Más suelo mojado de la partida
Most soaks in the match|Más rivales mojados
Most ground soaked on their team|Más suelo mojado de su equipo
Never got soaked|Nunca lo mojaron
Never soaked|Nunca lo mojaron
Top all-round score|Mejor puntuación
Soaked the fewest times|El menos mojado
Top-3 ground without soaking anyone|Top 3 de suelo sin mojar a nadie
Best all-round score against HULLBREAKER|El mejor contra HULLBREAKER
Dealt the most damage to the boss|Más daño al jefe
Most weak-point hits|Más golpes débiles
Popped the most crablets|Más cangrejitos
Washed the most boss water away|Limpió más agua del jefe
A Caribbean and Hawaiian water park: slides round the centre tower, gingerbread houses, tiki bars and a volcano out at sea.|Un parque acuático caribeño y hawaiano: toboganes en la torre, casas de colores, bares tiki y un volcán en el mar.
Painted balcony houses, a giant sand castle and two piers over warm water: take the lifeguard deck and rule the beach.|Casas de colores, un castillo de arena gigante y dos muelles: toma la torre y domina la playa.
A Victorian seaside square: fight round the Jubilee clock tower, under the colonnade and along the promenade.|Plaza junto al mar: pelea alrededor del reloj, bajo los arcos y por el paseo.
A container terminal at shift change: a gantry crane straddles the pier between two moored ships. Mind the water.|Puerto de contenedores con una grúa entre dos barcos. Cuidado con el agua.
Floating docks, a tug on blocks and a car ferry moored across the middle. Mind the water.|Muelles flotantes y un ferry en el centro. Cuidado con el agua.
An open salt works: sunken pans and boardwalks round a wind pump, with the shed roof and salt heap as high ground.|Una salina con pasarelas y un molino; el techo y el montón de sal son la altura.
Narrow shop streets and an iron gallery close in on the glass Market Hall, where the No. 3 tram waits under the clock.|Calles estrechas y una galería de hierro rodean el mercado de cristal.
Drained locks through a brick warehouse district: the canal splits the map, so hold the bridge and the gates.|El canal parte el mapa: controla el puente y las compuertas.
A whitewashed hill village: hold the terraces, fight for the stairs and drop in on the Piazzetta.|Pueblo blanco en la colina: controla las terrazas y las escaleras.
A container terminal at shift change: a gantry crane straddles the pier between two moored box ships.|Puerto de contenedores con una grúa entre dos barcos.
Leap up and slam down in a huge water shockwave.|Salta y cae con una gran onda de agua.
Hurl a rain cloud that soaks the ground below.|Lanza una nube que moja el suelo.
Throw Soak Bombs as fast as you like for a few seconds — no water needed. Your main weapon still works.|Lanza bombas sin gastar agua unos segundos. Tu arma sigue funcionando.
Stick Cling Charges to every wall in sight — no water needed. Your main weapon still works.|Pega cargas en las paredes sin gastar agua. Tu arma sigue funcionando.
Pelt foes with rapid-fire Pop Pellets — no water needed. Your main weapon still works.|Lluvia de bolitas sin gastar agua. Tu arma sigue funcionando.
Send a pack of Skitter Bombs chasing foes, each soaking a trail — no water needed. Your main weapon still works.|Manda bombas que persiguen rivales sin gastar agua.
Smother an area in Murk Bomb mist — no water needed. Your main weapon still works.|Cubre una zona de niebla sin gastar agua.
A force field that turns every hit into a shove instead of damage. Touch teammates to share it.|Escudo: los golpes solo empujan. Toca a tu equipo para compartirlo.
Reveals every enemy to your team on screen and on the map. Revealed foes move slower and burn through water faster.|Muestra a todos los rivales, que van más lentos y gastan más agua.
Pick a spot on the map and launch a missile. It lands as a huge swirling vortex of water.|Elige un punto del mapa: cae un gran remolino de agua.
A bazooka that fires tall twisters of water in quick succession — soaks foes at long range.|Bazuca de remolinos de agua que mojan desde lejos.
Hold up a huge speaker, aim it and click: it blasts a sound wave that goes through walls and soaks anything in its path.|Un altavoz gigante: su onda cruza paredes y moja todo.
Become an unstoppable giant wave. Race through any water (even the enemy's) and crash down on foes with a jump attack.|Conviértete en una ola imparable y cae sobre los rivales.
Blow up to three giant bubbles that wall off an area. Shoot them (you or your team) to set off a huge water blast.|Sopla hasta tres burbujas gigantes. Dispárales para que exploten.
Hover over the stage firing powerful blasts — jump for a boost. When it runs out you super jump back to where you took off (marked for everyone to see).|Vuela disparando. Al terminar vuelves al punto de salida, que todos ven.
Charge forward smashing with a giant stamp: each swing deflects attacks from the front and smashes bombs before they go off, but it turns slowly and is open from the sides and back. Swing mid-air for a flip that reaches further and hits behind you too. Throw it (sub) as a long-range blast — that ends the special.|Avanza golpeando con un sello gigante que frena ataques de frente. Lánzalo para terminar con una explosión.
Hold up a ball of water that charges over time, then throw it for a huge blast. Teammates' cheers (C) charge it faster and top up their own special.|Carga una bola de agua y lánzala. Los ánimos de tu equipo la cargan antes.
Cloaked in a mysterious aura, your sub becomes a grapple: latch onto walls from afar and zip over, main weapon in hand. You super jump back when it ends (marked for everyone to see).|Tu bomba se vuelve un gancho para volar entre paredes. Al terminar vuelves al inicio.
Ride a crab tank: gatling on fire, mortar on sub, roll into an armoured ball with swim. The tank can be shot down, and you're exposed from above and behind.|Monta un tanque cangrejo. Pueden tumbarlo y te ven por arriba y por detrás.
Bounces, arms when it lands, then bursts. Soaks anyone close.|Rebota, cae y explota. Moja a quien esté cerca.
Sticks to whatever it hits (floors, walls, ceilings) and blows after a moment with a wide blast.|Se pega donde cae y explota en grande.
Pops on impact. Cheap enough to throw twice: two direct hits or three near misses soak.|Explota al chocar. Gasta poco: puedes lanzar dos.
Scuttles after the nearest foe, laying a swimmable water trail, and bursts when it reaches them. It turns wide: sidestep it late.|Persigue al rival más cercano dejando agua, y explota.
Bursts into a sensing cloud. Foes it touches are tracked for your whole team. No damage.|Nube que marca a los rivales para tu equipo. No hace daño.
Drops a wall of falling water that stops enemy players and shots. It fades over time, faster when shot.|Pared de agua que frena rivales y disparos.
Sticks to any surface and sprays water around it in pulses, until it is shot or you get soaked.|Se pega y riega a su alrededor hasta que lo rompan.
Planted at your feet and hidden in your water. Foes who come close are hit and tracked. Two at a time.|Mina oculta en tu agua. Golpea y marca al que se acerque.
A super-jump point for your team. Place up to three; each takes two jumps.|Punto de salto de ola para tu equipo. Hasta tres.
Releases a poison mist that slows foes and drains their water. A direct hit keeps them poisoned until the mist fades.|Niebla que frena rivales y les quita agua.
Hold to shake it up (mash jump, keep moving): up to three blasts that hop it forward.|Agítala antes de lanzar: hasta tres explosiones.
Waddles after foes it senses near where it lands, noisily. Blows up where it lands if nobody is near.|Camina hacia los rivales cercanos y explota.
Locks onto a foe in mid-air, then darts at them and bursts into droplets. One out at a time.|Fija un rival en el aire y va hacia él.
A fast bolt fired a little low that skims and ricochets, puddling water on every bounce. Hits and its trail mark foes for your team.|Disparo rápido que rebota, deja charcos y marca rivales.
Spins out, hovers and shreds, whirls back round you, then bursts. Hit a foe and it bursts on them like a Soak Bomb. One out at a time.|Gira, vuelve hacia ti y explota.
Hurl a wave of water in an arc: aim higher to throw farther, lob it over cover. Full damage at any distance; two hits soak.|Lanza una ola en arco por encima de la cobertura. Dos golpes empapan.
Spin up, then unleash a stream of water. A full spin reaches farthest and fires longest.|Gírala y suelta un chorro. Cuanto más giro, más lejos.
Paired pistols. Jump while firing to dodge-roll; stand still after a roll for rapid, longer-range fire. Walking returns to dual mode.|Dos pistolas. Salta disparando para rodar; quieto disparas más lejos.
Dash along the ground leaving a thin trail, or swipe side to side to flick a spray of small globs.|Corre dejando un rastro o sacúdela para salpicar.
A shotgun spray of water pellets. Hold to open the canopy: a shield for you and your team. Keep holding to launch it as a rolling wall.|Ráfaga de gotas. Mantén para abrirlo como escudo y lanzarlo.
Draw to fill two rings, then loose three arrows at once: a flat fan on the ground, an upright one in the air. Past the first ring the arrows stick where they land and burst.|Tensa y suelta tres flechas que explotan al clavarse.
Tap for quick slashes that fling a crescent of water. Hold to charge an overhead cut that sends a long water wave. The blade itself hits hard: a charged cut soaks in one hit.|Toca para cortes rápidos; mantén para una gran ola.
Punch out water fists that burst a few metres ahead — with your gloves up, the sponge soaks part of any hit from the front. Hold fire and press jump to charge a long leap that splashes where you land, and sticks you to walls (holding on drains water).|Puños de agua. Los guantes frenan golpes de frente; con salto das un gran brinco.
Twin pistols, alternating fire. Jump while firing to dodge-roll, then plant and unload.|Dos pistolas alternas. Salta disparando para rodar.
Heaves a heavy wave of water in an arc: over cover, up ledges, a thick stripe where it lands.|Ola pesada en arco que deja una franja gruesa.
Hold to spin up, release for a long high-speed stream. The more charge, the longer it lasts.|Mantén para girar y suelta un chorro largo.
`;

// texts with a number or a name inside
const PATTERNS = [
  [/^\+(\d+) coins$/i, '+$1 monedas'],
  [/^([\d.]+)% margin$/i, '$1% de diferencia'],
  [/^(\d+) SEC$/i, '$1 s'],
  [/^(\d+) of (\d+)$/i, '$1 de $2'],
  [/^(\d+) OPTIONS$/i, '$1 opciones'],
  [/^(\d+) LOOKS$/i, '$1 estilos'],
  [/^NEED (.*) MORE$/i, 'Faltan $1'],
  [/^Swipe to see all (\d+) weapons ›$/i, 'Desliza para ver las $1 armas ›'],
  [/^([\d.,]+) MORE$/i, '$1'],
  [/^BUY$/i, 'Comprar'],
  [/^BUY (.+)$/i, 'Comprar $1'],
  [/^LV\.? (\d+)$/i, 'Niv. $1'],
  [/^LEVEL (\d+)$/i, 'Nivel $1'],
  [/^Opens at level (\d+)$/i, 'Se abre en el nivel $1'],
  [/^Reach level (\d+) to unlock$/i, 'Llega al nivel $1 para desbloquearlo'],
  [/^(\d+) 4 V 4$/i, '$1 4 contra 4'],
  [/^(.*?)\s*Uses (\d+)% of your water\.$/i, (m, a, n) => `${es(a) ?? a} Gasta ${n}% del agua.`.trim()],
  [/^(.+) in 30 seconds$/i, (m, a) => `${es(a) ?? a} en 30 segundos`],
  [/^Your squad of 8 against (.+)\.$/i, 'Tu equipo de 8 contra $1.'],
  [/^Everyone's one squad against (.+?), a giant crab in a rusted container\. Sink it before time runs out!$/i, 'Todo el equipo contra $1, un cangrejo gigante. ¡Húndelo antes de que acabe el tiempo!'],
  [/^(\d[\d,.]*)p soaked$/i, '$1 p mojados'],
  [/^(\d[\d,.]*) damage$/i, '$1 de daño'],
  [/^(\d+) crablets$/i, '$1 cangrejitos'],
  [/^(\d+) soaks?$/i, '$1 mojados'],
  [/^(\d+) weak-point hits$/i, '$1 golpes débiles'],
  [/^Soaked (\d+)×$/i, 'Mojado $1×'],
  [/^(\d[\d,.]*)p · 0 soaks$/i, '$1 p · 0 mojados'],
  [/^(.+) WINS!$/i, (m, a) => `¡Gana ${es(a) ?? a}!`],
  [/^WAVE JUMP → (.+)$/i, 'Salto de ola → $1'],
  [/^(\d+) bots? join (the squad|in)$/i, 'Entran $1 bots'],
  [/^(\d+) of (\d+) ready$/i, '$1 de $2 listos'],
  [/^(.+) joined the room$/i, '$1 entró a la sala'],
  [/^(.+) left the match$/i, '$1 salió de la partida'],
  [/^You soaked (.+)!$/i, '¡Mojaste a $1!'],
  [/^(.+) got soaked by (.+)$/i, '$2 mojó a $1'],
  [/^(.+) got soaked$/i, '$1 quedó empapado'],
  [/^(\S+) soaked (\S+)$/i, '$1 mojó a $2'],
  [/^Waiting for (.+) to ready up$/i, 'Esperando a $1'],
  [/^Waiting for (.+)$/i, 'Esperando a $1'],
  [/^Connecting to room (\w+)…$/i, 'Entrando a la sala $1…'],
  [/^SOAK STREAK ×(\d+)$/i, 'Racha de $1'],
  [/^PENALTY \+(\d+)$/i, 'Castigo +$1'],
  [/^ZONE SHIFTED → (.+)$/i, (m, a) => `La zona cambió → ${es(a) ?? a}`],
  [/^(.+) SIDE$/i, 'Lado $1'],
  [/^HELD BY (.+)$/i, 'La tiene $1'],
  [/^(\d+)% HP left$/i, 'Le queda $1%'],
  [/^(\d+) XP to next level$/i, '$1 XP para subir'],
  [/^([\d,.]+) XP to next level$/i, '$1 XP para subir'],
  [/^(.+) SUNK$/i, '$1 hundido'],
  [/^(.+) is on the map$/i, (m, a) => `${es(a) ?? a} en el mapa`],
  [/^for (\d+) seconds$/i, 'por $1 segundos'],
  [/^Ended (.+)'s streak$/i, 'Racha de $1 cortada'],
  [/^(.+)'s beacon · (\d+)$/i, 'Baliza de $1 · $2'],
  [/^Your beacon · (\d+)$/i, 'Tu baliza · $1'],
  [/^(.+) · TRACKED$/i, '$1 · te ven'],
];

const key = (s) => s.toLowerCase().replace(/’/g, "'");
const dict = new Map();
for (const line of TABLE.split('\n')) {
  const i = line.indexOf('|');
  if (i > 0) dict.set(key(line.slice(0, i)), line.slice(i + 1));
}

/** Spanish for one phrase, or null when there is none. Keeps ALL CAPS when the source was. */
export function es(src) {
  const s = src.replace(/\s+/g, ' ').trim();
  if (!s) return null;
  let out = dict.get(key(s)) ?? null;
  if (out == null) {
    const k = s.replace(/’/g, "'");
    for (const [re, to] of PATTERNS) if (re.test(k)) { out = k.replace(re, to); break; }
  }
  if (out == null && s.includes(' · ')) {   // "Soak War · Playa Caribe · DAY": part by part
    const parts = s.split(' · '), done = parts.map((x) => es(x));
    if (done.some((x) => x != null)) out = parts.map((x, i) => done[i] ?? x).join(' · ');
  }
  if (out == null && /[^!]!$/.test(s)) { const inner = es(s.slice(0, -1)); if (inner != null) out = `¡${inner}!`; }   // "TWISTER CANNON!"
  if (out == null) return null;
  return s === s.toUpperCase() && /[A-Z]{2}/.test(s) ? out.toUpperCase() : out;
}

const ATTRS = ['placeholder', 'title', 'aria-label'];
function text(node) {
  const v = node.nodeValue;
  if (!v || !/[A-Za-z]/.test(v)) return;
  const out = es(v);
  if (out == null) return;
  const next = v.match(/^\s*/)[0] + out + v.match(/\s*$/)[0];
  if (next !== v) node.nodeValue = next;
}
function walk(node) {
  if (node.nodeType === 3) { text(node); return; }
  if (node.nodeType !== 1 || node.nodeName === 'STYLE' || node.nodeName === 'SCRIPT') return;
  for (const a of ATTRS) {
    const v = node.getAttribute(a), out = v && es(v);
    if (out && out !== v) node.setAttribute(a, out);
  }
  for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
}

/** Translate everything under `root` now and whatever is added or rewritten later. */
export function installSpanish(root = document.body, force = false) {
  if (!ES && !force) return null;
  document.documentElement.lang = 'es';
  walk(root);
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') text(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  mo.observe(root, { childList: true, characterData: true, subtree: true });
  return mo;
}
