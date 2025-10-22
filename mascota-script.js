document.addEventListener('DOMContentLoaded', () => {
    // --- SELECTORES DE ELEMENTOS ---
    const startScreen = document.getElementById('start-screen');
    const petInterface = document.getElementById('pet-interface');
    const startButton = document.getElementById('start-button');
    const petImage = document.getElementById('pet-image');
    const finalCardContainer = document.getElementById('final-card-container');
    const petDialogue = document.getElementById('pet-dialogue');
    const happinessBar = document.querySelector('.level.happiness');
    const energyBar = document.querySelector('.level.energy');
    const actionMenu = document.getElementById('action-menu');
    const actionButtons = document.querySelectorAll('#action-menu button');
    // --- SELECTORES DEL REPRODUCTOR DE AUDIO Y FINAL ---
    const anniversarySong = document.getElementById('anniversary-song');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const progressBarContainer = document.getElementById('progress-bar-container');
    const progressBar = document.getElementById('progress-bar');
    const continueToTimelineBtn = document.getElementById('continue-to-timeline-btn');
    const notebookFinalContainer = document.getElementById('notebook-final-container');
    const restartBtn = document.getElementById('restart-btn');


    // --- ESTADO INICIAL DE LA MASCOTA ---
    const petState = {
        happiness: 10, // Estado inicial bajo
        energy: 10,    // Estado inicial bajo
        gameEnded: false, // Para evitar que la secuencia final se repita
        isInteracting: false, // Para bloquear acciones
    };

    // --- ESTADO DEL MOVIMIENTO DE PATRULLA ---
    const patrol = {
        // Posición inicial absoluta (top-left corner del gato) dentro de pet-room
        posX: 368, // (150 + (650-64))/2 = 368
        posY: 278, // (220 + (400-64))/2 = 278
        dirX: 1, // Dirección X: 1 (derecha), -1 (izquierda), 0 (sin mov. horizontal)
        dirY: 0, // Dirección Y: 1 (abajo), -1 (arriba), 0 (sin mov. vertical)
        speed: 1, // Velocidad de movimiento
        interval: null, // Variable para el intervalo de movimiento
    };

    // Límites del área caminable (piso lila) para el top-left corner del gato (64x64px)
    // Asumiendo pet-room es 800x448px
    const walkBoundaries = {
        minX: 150,
        maxX: 650 - 64, // 586
        minY: 220,
        maxY: 400 - 64, // 336
    };

    // --- RUTAS DE LOS GIFS Y PNGs ---
    const petGifs = {
        sit: 'assets/gato-sentado.gif', // Usamos el GIF para consistencia
        walkUp: 'assets/gato-camina-arriba.gif',
        walkDown: 'assets/gato-camina-abajo.gif',
        walkRight: 'assets/gato-camina-derecha.gif',
        walkLeft: 'assets/gato-camina-izquierda.gif',
        eat: 'assets/gato-aseo.gif', // Usamos aseo.gif temporalmente como solicitaste
        bathe: 'assets/gato-aseo.gif',
        sleep: 'assets/gato-dormir.gif',
    };

    // --- LÓGICA DE DIÁLOGO ---
    const positivePhrases = [
        "¡Miau! ¿Me das un mimito?",
        "Mi corazón ronronea por ti, humano/a.",
        "Tu mirada es más dulce que la crema que robé de la mesa.",
        "Eres mi persona favorita para acurrucarme.",
        "No te muevas, estoy cargando mi ronroneo especial para ti.",
        "¿Sabes qué es mejor que una siesta? ¡Tú!",
        "Eres mi razón para no dormir las 20 horas completas... ¡casi!",
        "Hoy mi felicidad tiene nombre y eres tú.",
        "Eres más brillante que mi plato de atún.",
        "Si ronronear fuera un delito, estaría en la cárcel por ti.",
        "Tu mirada me hace olvidar que la siesta existe.",
        "Con ese encanto, creo que eres mi juguete favorito.",
        "Eres la persona que necesito para supervisar mis 18 horas de sueño.",
        "¿Sabes qué día es hoy? El día de la felicidad gatuna.",
        "Te amo más que a una caja de cartón.",
        "¡Qué suerte tengo de no ser alérgico/a a ti!",
        "Miau."
    ];
    let dialogueInterval = null;
    let lastPhraseIndex = -1; // Para evitar que se repita la misma frase
    const wakingUpPhrases = ["Eres lindo/a", "Me encantas", "Te amo, digo miau"];
    
    // Nuevos arrays de frases para cada acción
    const eatPhrases = [
        "¡Qué rico! Justo lo que necesitaba.",
        "Mmm, mi plato favorito.",
        "Gracias por la comida, humano.",
        "Esto me da energía para... otra siesta."
    ];
    const bathePhrases = [
        "¡Brrr! ¡Pero qué limpio quedé!",
        "Odio el agua, pero me siento fresco.",
        "Ya terminé, ahora necesito secarme en tu regazo.",
        "¡Miau! ¡Burbujas!"
    ];

    // --- EFECTOS DE SONIDO ---
    const sounds = {
        eat: new Audio('assets/sounds/eat.wav'),
        bathe: new Audio('assets/sounds/splash.wav'),
        sleep: new Audio('assets/sounds/sleep.wav'),
        click: new Audio('assets/sounds/click.wav'),
        start: new Audio('assets/sounds/start.wav'),
        break: new Audio('assets/sounds/break.wav'), // Sonido para romper los bloques
    };

    // =================================================================
    // --- LÓGICA DE TRANSICIÓN Y ESTADO ---
    // =================================================================

    // Al hacer clic en "PRESS START"
    startButton.addEventListener('click', (e) => {
        e.preventDefault();
        playSound(sounds.start);
        
        // Ocultar la pantalla de inicio y mostrar la interfaz de la mascota
        startScreen.classList.add('hidden');
        petInterface.classList.remove('hidden');
        
        // Iniciar el juego
        setTimeout(() => {
            startGame();
        }, 0); // Inicia inmediatamente
    });

    function startGame() {
        updateStatusBars();
        startPatrol(); // Iniciar el movimiento de patrulla
        startNaturalDecay(); // Iniciar el decaimiento de las estadísticas
    }

    // Inicia el decaimiento natural de las estadísticas
    function startNaturalDecay() {
        setInterval(() => {
            if (petState.isInteracting) return; // No decae durante una acción
            petState.happiness = Math.max(0, petState.happiness - 1);
            petState.energy = Math.max(0, petState.energy - 1);
            updateStatusBars();
        }, 60000); // Disminuye 1 punto cada 60 segundos
    }

    // Función para actualizar las barras de estado visualmente
    function updateStatusBars() {
        happinessBar.style.width = `${petState.happiness}%`;
        energyBar.style.width = `${petState.energy}%`;

        // Comprobar si se ha alcanzado el final del juego
        if (petState.happiness >= 100 && !petState.gameEnded) {
            petState.gameEnded = true;
            endGameSequence();
        }
    }

    // Función para reproducir sonidos
    function playSound(sound) {
        if (sound) {
            sound.currentTime = 0; // Rebobina al principio por si se reproduce rápidamente
            sound.play();
        }
    }

    // =================================================================
    // --- LÓGICA DE ANIMACIÓN ---
    // =================================================================

    // Secuencia del final del juego
    function endGameSequence() {
        // Detener todos los procesos del juego
        stopPatrol();
        stopDialogueInterval(); // Detiene las frases de piropo
        clearInterval(patrol.interval); // Doble seguridad para detener el movimiento
        petState.isInteracting = true; // Bloquear todas las interacciones

        // El gato se sienta y dice su frase de despedida
        petImage.src = petGifs.sit; // Asegurarse de que el gato esté sentado
        
        // Muestra la frase de despedida por 3 segundos
        positionDialogueBubble();
        petDialogue.innerText = "Ya me debo ir.";
        petDialogue.classList.remove('hidden');

        // Esperar 3 segundos antes de desaparecer y mostrar la carta
        setTimeout(() => {
            // Ocultar toda la interfaz del juego
            petInterface.classList.add('hidden');
            // Mostrar la carta final
            finalCardContainer.classList.remove('hidden'); // Mostrar la carta final
            // Iniciar la lógica del reproductor de audio y reproducir la canción
            typeWriterEffect(document.querySelector('#final-card-container .card-text p:nth-child(1)'), 0, 50);
            typeWriterEffect(document.querySelector('#final-card-container .card-text p:nth-child(2)'), 0, 50, 2000); // Retraso para el segundo párrafo
            anniversarySong.play();
            setupAudioPlayer();
        }, 3000);
    }

    // Inicia el intervalo para que la mascota "hable"
    function startDialogueInterval() {
        if (dialogueInterval) clearInterval(dialogueInterval);
        if (petState.happiness >= 100) return; // No hablar si está 100% feliz

        dialogueInterval = setInterval(() => {
            showRandomPhrase();
        }, 5000); // Intenta hablar cada 5 segundos
    }

    // Detiene el intervalo de diálogo
    function stopDialogueInterval() {
        clearInterval(dialogueInterval);
        dialogueInterval = null;
    }

    // Muestra una frase aleatoria en la burbuja de diálogo
    function showRandomPhrase(phraseArray = positivePhrases) {
        // Si el array está vacío, no hace nada
        if (phraseArray.length === 0) {
            return;
        }

        let newIndex;
        // Si solo hay una frase, la muestra
        if (phraseArray.length === 1) {
            newIndex = 0;
        } else {
            // Bucle para asegurar que la nueva frase no sea la misma que la anterior
            do {
                newIndex = Math.floor(Math.random() * phraseArray.length);
            } while (newIndex === lastPhraseIndex);
        }

        lastPhraseIndex = newIndex; // Guardar el índice de la frase actual
        const phrase = phraseArray[newIndex]; // Usar el array de frases correcto

        showDialogue(phrase);
    }

    // Muestra una frase específica en la burbuja de diálogo
    function showDialogue(phrase) {
        petDialogue.innerText = phrase;
        petDialogue.classList.remove('hidden');
        positionDialogueBubble(); // Posiciona la burbuja DESPUÉS de hacerla visible
        setTimeout(() => petDialogue.classList.add('hidden'), 13000); // Ocultar después de 13 segundos (9 + 4)
    }

    // Posiciona la burbuja de diálogo sobre la mascota
    function positionDialogueBubble() {
        if (petDialogue.classList.contains('hidden')) return; // No calcular si está oculta

        const petRect = petImage.getBoundingClientRect(); // Coordenadas del gato
        const dialogueRect = petDialogue.getBoundingClientRect(); // Dimensiones de la burbuja

        // Centra la burbuja horizontalmente sobre el gato
        const newLeft = patrol.posX + (petRect.width / 2) - (dialogueRect.width / 2);
        // Coloca la burbuja justo encima del gato con un pequeño margen
        const newTop = patrol.posY - dialogueRect.height - 10;

        petDialogue.style.left = `${newLeft}px`;
        petDialogue.style.top = `${newTop}px`;
    }

    // --- LÓGICA DEL REPRODUCTOR DE AUDIO PERSONALIZADO ---
    function setupAudioPlayer() {
        // Botón de Play/Pause
        playPauseBtn.addEventListener('click', () => {
            if (anniversarySong.paused) {
                anniversarySong.play();
                playPauseBtn.textContent = 'PAUSE';
            } else {
                anniversarySong.pause();
                playPauseBtn.textContent = 'PLAY';
            }
        });

        // Actualizar barra de progreso
        anniversarySong.addEventListener('timeupdate', () => {
            const progressPercent = (anniversarySong.currentTime / anniversarySong.duration) * 100;
            progressBar.style.width = `${progressPercent}%`;
        });

        // Permitir buscar en la canción haciendo clic en la barra
        progressBarContainer.addEventListener('click', (e) => {
            const barWidth = progressBarContainer.clientWidth;
            const clickX = e.offsetX;
            const duration = anniversarySong.duration;
            anniversarySong.currentTime = (clickX / barWidth) * duration;
        });
    }

    // Función para el efecto de escritura
    function typeWriterEffect(element, charIndex, delay, startDelay = 0) {
        const originalText = element.textContent;
        element.textContent = ''; // Limpiar el texto original
        element.style.width = '0'; // Resetear ancho para la animación
        element.style.whiteSpace = 'nowrap'; // Asegurar que no se rompa la línea
        element.style.overflow = 'hidden'; // Ocultar el desbordamiento
        element.style.borderRight = '.1em solid #fff'; // Cursor

        setTimeout(() => {
            let i = charIndex;
            const typingInterval = setInterval(() => {
                if (i < originalText.length) {
                    element.textContent += originalText.charAt(i);
                    i++;
                } else {
                    clearInterval(typingInterval);
                    element.style.borderRight = 'none'; // Quitar el cursor al finalizar
                    element.style.whiteSpace = 'normal'; // Permitir que el texto fluya normalmente
                    element.style.width = 'auto'; // Ajustar ancho automáticamente
                }
            }, delay);
        }, startDelay);
    }

    // Al hacer clic en "Continuar" en la carta final
    continueToTimelineBtn.addEventListener('click', () => {
        finalCardContainer.classList.add('hidden');
        notebookFinalContainer.classList.remove('hidden');
        // No hay cambio de fondo del body, el notebook-final-container ya tiene su propio fondo blanco
    });

    // Al hacer clic en "Volver al Inicio" en el cuaderno final
    restartBtn.addEventListener('click', () => {
        window.location.reload(); // Recarga la página para volver al inicio
    });


    // Elige una nueva dirección aleatoria para patrullar
    function pickNewPatrolDirection() {
        const directions = [
            { x: 1, y: 0 },   // Derecha
            { x: -1, y: 0 },  // Izquierda
            { x: 0, y: 1 },   // Abajo
            { x: 0, y: -1 },  // Arriba
        ];
        const newDirection = directions[Math.floor(Math.random() * directions.length)];
        patrol.dirX = newDirection.x;
        patrol.dirY = newDirection.y;

        // Detener el diálogo en cuanto empieza a moverse
        stopDialogueInterval();

        // Asignar el GIF correcto para la nueva dirección
        if (patrol.dirX === 1) petImage.src = petGifs.walkRight;
        else if (patrol.dirX === -1) petImage.src = petGifs.walkLeft;
        else if (patrol.dirY === 1) petImage.src = petGifs.walkDown;
        else if (patrol.dirY === -1) petImage.src = petGifs.walkUp;
    }

    // Inicia el movimiento de patrulla
    function startPatrol() {
        if (patrol.interval) clearInterval(patrol.interval); // Limpiar intervalo anterior si existe
        
        pickNewPatrolDirection(); // Elige la primera dirección

        patrol.interval = setInterval(() => {
            if (petState.isInteracting) return;

            // Calcular nueva posición
            let potentialPosX = patrol.posX + patrol.speed * patrol.dirX;
            let potentialPosY = patrol.posY + patrol.speed * patrol.dirY;

            // Comprobar límites y rebotar si es necesario
            let hasBounced = false;
            if (potentialPosX > walkBoundaries.maxX) {
                potentialPosX = walkBoundaries.maxX; // Clamp to boundary
                patrol.dirX *= -1; // Invierte dirección horizontal
                hasBounced = true;
            } else if (potentialPosX < walkBoundaries.minX) {
                potentialPosX = walkBoundaries.minX; // Clamp to boundary
                patrol.dirX *= -1; // Invierte dirección horizontal
                hasBounced = true;
            }

            if (potentialPosY > walkBoundaries.maxY) {
                potentialPosY = walkBoundaries.maxY; // Clamp to boundary
                patrol.dirY *= -1; // Invierte dirección vertical
                hasBounced = true;
            } else if (potentialPosY < walkBoundaries.minY) {
                potentialPosY = walkBoundaries.minY; // Clamp to boundary
                patrol.dirY *= -1; // Invierte dirección vertical
                hasBounced = true;
            }

            // If bounced, update GIF to reflect new direction
            if (hasBounced) {
                if (patrol.dirX === 1) petImage.src = petGifs.walkRight;
                else if (patrol.dirX === -1) petImage.src = petGifs.walkLeft;
                else if (patrol.dirY === 1) petImage.src = petGifs.walkDown;
                else if (patrol.dirY === -1) petImage.src = petGifs.walkUp;
            }

            // Apply new position
            patrol.posX = potentialPosX;
            patrol.posY = potentialPosY;
            petImage.style.transform = `translate(${patrol.posX}px, ${patrol.posY}px)`;

            // Actualiza la posición de la burbuja en cada frame si está visible
            if (!petDialogue.classList.contains('hidden')) {
                positionDialogueBubble();
            }

        }, 16); // ~60 FPS
    }

    // Detiene el movimiento de patrulla y deja a la mascota sentada
    function stopPatrol() {
        clearInterval(patrol.interval);
        patrol.interval = null;
        if (petImage.src !== petGifs.sleep) { // No cambiar si está durmiendo
            petImage.src = petGifs.sit;
            startDialogueInterval(); // Iniciar el diálogo porque ahora está quieto
        }
    }

    // Realiza una acción temporal (Comer, Bañar)
    function performTemporaryAction(actionGif, duration) {
        if (petState.isInteracting) return;

        petState.isInteracting = true;
        stopPatrol();
        petImage.src = actionGif;

        // Lógica especial para "Bañar" para evitar temblores
        if (actionGif === petGifs.bathe) {
            // Aplicamos la animación de parpadeo directamente y la limpiamos después
            petImage.style.animation = 'bubble-blink 0.5s linear 3';
        }

        setTimeout(() => {
            // Vuelve a estar sentado y reanuda la patrulla
            petState.isInteracting = false;
            stopPatrol(); // Pone al gato en estado "sentado" e inicia el diálogo
            startPatrol();
        }, duration);
    }

    // =================================================================
    // --- LÓGICA DE INTERACTIVIDAD ---
    // =================================================================

    // Al hacer clic en la mascota, mostrar/ocultar el menú de acciones
    petImage.addEventListener('click', () => {
        if (petState.isInteracting) return; // No mostrar menú durante una acción

        actionMenu.classList.toggle('hidden');
    });

    // Al hacer clic en un botón de acción
    actionButtons.forEach(button => {
        button.addEventListener('click', () => {
            playSound(sounds.click); // Sonido de clic al pulsar un botón
            const action = button.dataset.action;
            actionMenu.classList.add('hidden'); // Ocultar menú

            switch (action) {
                case 'eat':
                    playSound(sounds.eat);
                    petState.energy = Math.min(100, petState.energy + 10); // Aumenta energía
                    petState.happiness = Math.min(100, petState.happiness + 10); // Aumenta felicidad
                    showRandomPhrase(eatPhrases); // Muestra una frase de comida
                    performTemporaryAction(petGifs.eat, 2000);
                    break;
                case 'bathe':
                    playSound(sounds.bathe);
                    petState.energy = Math.max(0, petState.energy - 5); // Disminuye energía
                    petState.happiness = Math.min(100, petState.happiness + 15); // Aumenta felicidad
                    showRandomPhrase(bathePhrases); // Muestra una frase de baño
                    performTemporaryAction(petGifs.bathe, 2000);
                    break;
                case 'sleep':
                    playSound(sounds.sleep);
                    if (petState.isInteracting) return;
                    petState.isInteracting = true;
                    stopPatrol();
                    petImage.src = petGifs.sleep;

                    petState.energy = Math.min(100, petState.energy + 40); // Aumenta energía
                    petState.happiness = Math.min(100, petState.happiness + 10); // Aumenta felicidad

                    setTimeout(() => {
                        // Vuelve a estar sentado y reanuda la patrulla
                        petState.isInteracting = false;
                        petImage.style.animation = ''; // Limpiar cualquier animación residual
                        updateStatusBars(); // Actualiza las barras después de despertar
                        // Muestra una frase cariñosa al despertar
                        const wakeUpPhrase = wakingUpPhrases[Math.floor(Math.random() * wakingUpPhrases.length)];
                        showDialogue(wakeUpPhrase);
                        petImage.src = petGifs.sit;
                        startPatrol();
                    }, 5000); // La mascota duerme por 5 segundos
                    break;
            }
            updateStatusBars();
        });
    });

    // Ocultar el menú si se hace clic fuera de él
    document.addEventListener('click', (e) => {
        if (!petImage.contains(e.target) && !actionMenu.contains(e.target)) {
            actionMenu.classList.add('hidden');
        }
    });
});