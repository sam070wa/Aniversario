document.addEventListener('DOMContentLoaded', () => {
    // Seleccionamos el botón por su ID
    const glitchButton = document.getElementById('glitch-button');

    // Verificamos que el botón exista antes de añadir el listener
    if (glitchButton) {
        glitchButton.addEventListener('click', (event) => {
            // Prevenimos el comportamiento por defecto del enlace (no navegar inmediatamente)
            event.preventDefault();

            // Añadimos una clase al body para activar el efecto de glitch a pantalla completa
            document.body.classList.add('glitch-active');

            // Configuramos un temporizador para redirigir después de 1.5 segundos
            setTimeout(() => {
                window.location.href = 'mascota.html'; // Redirige a la URL ficticia
            }, 1500);
        });
    }
});