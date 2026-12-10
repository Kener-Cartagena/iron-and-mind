// ============================================================ //
//  FORJA & MENTE — script.js                                    //
// ============================================================ //

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================= //
// Pantalla de Bienvenida (Splash) //
// ============================= //
window.addEventListener('DOMContentLoaded', () => {
    const splash = document.getElementById('splash-screen');
    if (!splash) return;

    document.body.classList.add('splash-active');

    const finish = () => {
        if (splash.classList.contains('no-anim')) return;
        splash.classList.add('no-anim');
        document.body.classList.remove('splash-active');
    };

    // Termina exactamente cuando acaba la animación CSS (sin números mágicos).
    splash.addEventListener('animationend', e => {
        if (e.target === splash && e.animationName === 'splashOut') finish();
    });

    // Toca / haz clic para saltarla.
    splash.addEventListener('click', () => {
        const current = getComputedStyle(splash).opacity;
        splash.style.animation = 'none';
        splash.animate(
            [{ opacity: current }, { opacity: 0 }],
            { duration: 300, easing: 'ease-in', fill: 'forwards' }
        ).onfinish = finish;
    });

    // Red de seguridad por si el navegador no dispara animationend.
    setTimeout(finish, 4800);
});

// Citas Filosóficas (cada una con su categoría)
const defaultQuotes = [
    { text: "Tú tienes poder sobre tu mente, no sobre los acontecimientos. Date cuenta de esto y encontrarás la fuerza.", author: "Marco Aurelio (Meditaciones)", cat: "Libertad" },
    { text: "No es que tengamos poco tiempo, sino que perdemos mucho.", author: "Séneca", cat: "Existencia" },
    { text: "El reino de los cielos está dentro de vosotros.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "El caballero lloró al darse cuenta de que si no se amaba a sí mismo, no podía amar realmente a los demás.", author: "El Caballero de la Armadura Oxidada", cat: "Amor" },
    { text: "Al despertar una mañana de un sueño intranquilo, Gregorio Samsa se encontró transformado...", author: "Franz Kafka (La Metamorfosis)", cat: "Existencia" },
    { text: "Ante la ley hay un guardián. Un campesino se presenta ante este guardián y le pide permiso para entrar.", author: "Franz Kafka (Ante la Ley)", cat: "Libertad" },
    { text: "Al hombre se le puede arrebatar todo salvo una cosa: la última de las libertades humanas, la elección de su actitud.", author: "Viktor Frankl (El hombre en busca de sentido)", cat: "Libertad" },
    { text: "Cuando quieres algo, todo el universo conspira para que realices tu deseo.", author: "Paulo Coelho (El Alquimista)", cat: "Propósito" },
    { text: "A la mañana, cuando te cueste levantarte, ten en mano este pensamiento: 'Me levanto para hacer el trabajo de un ser humano'", author: "Marco Aurelio (Meditaciones)", cat: "Disciplina" },
    { text: "Un piloto se demuestra en la tempestad, y un soldado en la batalla. ¿Por qué temes a las dificultades si son las que te prueban?", author: "Séneca (Cartas a Lucilio)", cat: "Dolor" },
    { text: "Por sus frutos los conoceréis. ¿Acaso se cosechan uvas de los espinos o higos de los abrojos?", author: "Jesús de Nazaret", cat: "Carácter" },
    { text: "Casi todo el mundo está atrapado en su armadura. Solo que algunos la llevan por dentro y otros por fuera.", author: "El Caballero de la Armadura Oxidada (Robert Fisher)", cat: "Libertad" },
    { text: "Cuando ya no somos capaces de cambiar una situación, nos enfrentamos al desafío de cambiar a nosotros mismos.", author: "Viktor Frankl (El hombre en busca de sentido)", cat: "Dolor" },
    { text: "Un camino hay, pero es un camino que no lleva a ninguna parte; solo es caminar.", author: "Franz Kafka (Cuadernos en octavo)", cat: "Existencia" },
    { text: "Es precisamente la posibilidad de realizar un sueño lo que hace que la vida sea interesante.", author: "Paulo Coelho (El Alquimista)", cat: "Propósito" },
    { text: "Que no te arrastre el torbellino. En todo impulso, rinde homenaje a la justicia, y en toda representación, conserva la facultad de comprender.", author: "Marco Aurelio (Meditaciones)", cat: "Disciplina" },
    { text: "Nadie te devolverá tus años, nadie te restituirá a ti mismo. Tu vida seguirá el curso que comenzó.", author: "Séneca (Sobre la brevedad de la vida)", cat: "Existencia" },
    { text: "El hombre que se levanta por encima de su dolor es el que encuentra el verdadero propósito de su existencia.", author: "Viktor Frankl (El hombre en busca de sentido)", cat: "Dolor" },
    { text: "La mejor venganza es no ser como tu enemigo.", author: "Marco Aurelio (Meditaciones)", cat: "Carácter" },
    { text: "Sufrimos más a menudo en la imaginación que en la realidad.", author: "Séneca (Cartas a Lucilio)", cat: "Dolor" },
    { text: "Pidan y se les dará; busquen y hallarán; llamen y se les abrirá.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "Permanecer en el camino es lo que da sentido al viaje, no llegar a la meta.", author: "El Caballero de la Armadura Oxidada (Robert Fisher)", cat: "Propósito" },
    { text: "A partir de cierto punto no hay regreso. Ese es el punto que hay que alcanzar.", author: "Franz Kafka (Aforismos de Zürau)", cat: "Disciplina" },
    { text: "Los que tienen un 'porqué' para vivir, pueden soportar casi cualquier 'cómo'.", author: "Viktor Frankl (El hombre en busca de sentido)", cat: "Propósito" },
    { text: "La felicidad no es un fin en sí mismo, es la consecuencia de haber vivido con propósito.", author: "Viktor Frankl (El hombre en busca de sentido)", cat: "Propósito" },
    { text: "Comienza de una vez a vivir y cuenta cada día como una vida diferente.", author: "Séneca (Cartas a Lucilio)", cat: "Existencia" },
    { text: "Padecerás menos si recuerdas que nada de lo que te rodea te pertenece del todo.", author: "Marco Aurelio (Meditaciones)", cat: "Existencia" },
    { text: "Que extraño regalo... es tocar fondo y ser despojado de tu orgullo y de tu ego.", author: "Marco Aurelio", cat: "Dolor" },
    { text: "La felicidad de tu vida depende de la calidad de tus pensamientos.", author: "Marco Aurelio (Meditaciones)", cat: "Carácter" },
    { text: "Haz cada acto de tu vida como si fuera el último.", author: "Marco Aurelio (Meditaciones)", cat: "Disciplina" },
    { text: "La vida de un hombre es lo que sus pensamientos hacen de ella.", author: "Marco Aurelio (Meditaciones)", cat: "Carácter" },
    { text: "Si no es correcto, no lo hagas; si no es verdad, no lo digas.", author: "Marco Aurelio (Meditaciones)", cat: "Carácter" },
    { text: "El impedimento a la acción impulsa la acción. Lo que se interpone en el camino se convierte en el camino.", author: "Marco Aurelio (Meditaciones)", cat: "Disciplina" },
    { text: "No pierdas más tiempo discutiendo sobre lo que debe ser un hombre bueno. Sé uno.", author: "Marco Aurelio (Meditaciones)", cat: "Disciplina" },
    { text: "Recuerda que muy poco se necesita para tener una vida feliz.", author: "Marco Aurelio (Meditaciones)", cat: "Existencia" },
    { text: "Tu vida es una expresión de todos los pensamientos que has tenido.", author: "Marco Aurelio (Meditaciones)", cat: "Existencia" },
    { text: "Acepta las cosas a las que te ata el destino y ama a las personas con las que el destino te reúne.", author: "Marco Aurelio (Meditaciones)", cat: "Amor" },
    { text: "El alma se tiñe del color de sus pensamientos.", author: "Marco Aurelio (Meditaciones)", cat: "Carácter" },
    { text: "Cuando te levantes por la mañana, piensa en el privilegio de estar vivo: respirar, pensar, disfrutar y amar.", author: "Marco Aurelio (Meditaciones)", cat: "Existencia" },
    { text: "¿De qué le sirve al hombre ganar el mundo entero si pierde su alma?", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "Porque donde esté tu tesoro, allí estará también tu corazón.", author: "Jesús de Nazaret", cat: "Propósito" },
    { text: "No juzguen, para que no sean juzgados.", author: "Jesús de Nazaret", cat: "Amor" },
    { text: "El que quiera ser grande entre ustedes deberá ser su servidor.", author: "Jesús de Nazaret", cat: "Carácter" },
    { text: "Porque el que se enaltece será humillado, y el que se humilla será enaltecido.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "No teman a los que matan el cuerpo, pero no pueden matar el alma.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "No se preocupen por el mañana, porque el mañana traerá su propia preocupación.", author: "Jesús de Nazaret", cat: "Existencia" },
    { text: "Bienaventurados los que tienen hambre y sed de justicia, porque serán saciados.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "Amen a sus enemigos y oren por quienes los persiguen.", author: "Jesús de Nazaret", cat: "Amor" },
    { text: "El que quiera salvar su vida, la perderá; pero el que pierda su vida por causa de mí, la encontrará.", author: "Jesús de Nazaret", cat: "Fe" },
    { text: "En esto conocerán todos que son mis discípulos: si tienen amor los unos por los otros.", author: "Jesús de Nazaret", cat: "Amor" },
    { text: "Porque al que tiene, se le dará y tendrá en abundancia; pero al que no tiene, aun lo que tiene le será quitado.", author: "Jesús de Nazaret", cat: "Propósito" },
    { text: "Un libro debe ser el hacha que rompa el mar helado dentro de nosotros.", author: "Franz Kafka (Carta a Oskar Pollak)", cat: "Dolor" },
    { text: "El sentido de la vida es que termina.", author: "Franz Kafka (Cuadernos)", cat: "Existencia" },
    { text: "No desesperes, ni siquiera porque no desesperas. Cuando todo parece terminado, surgen nuevas fuerzas.", author: "Franz Kafka (Aforismos de Zürau)", cat: "Dolor" },
    { text: "Hay una meta, pero no hay camino; lo que llamamos camino es solo vacilación.", author: "Franz Kafka (Aforismos de Zürau)", cat: "Propósito" },
    { text: "El aislamiento es una forma de conocerse a uno mismo.", author: "Franz Kafka", cat: "Libertad" },
    { text: "El insulto deshonra a quien lo profiere, no a quien lo recibe.", author: "Diógenes de Sinope", cat: "Carácter" },
    { text: "No es que esté loco; simplemente no deseo vivir como ustedes.", author: "Diógenes de Sinope", cat: "Libertad" },
    { text: "La pobreza es una virtud que se aprende.", author: "Diógenes de Sinope", cat: "Libertad" },
    { text: "El arte de vivir bien consiste en hacer de la necesidad una virtud.", author: "Diógenes de Sinope", cat: "Disciplina" },
    { text: "Cuando Alejandro Magno le preguntó qué podía hacer por él, Diógenes respondió: «Apártate, me estás quitando el sol».", author: "Diógenes de Sinope", cat: "Libertad" },
    { text: "La calumnia es solo ruido; la verdad no necesita defenderse.", author: "Diógenes de Sinope", cat: "Carácter" },
    { text: "La virtud no necesita discursos: se demuestra con la vida.", author: "Diógenes de Sinope", cat: "Carácter" },
    { text: "La victoria pertenece al más perseverante.", author: "Napoleón Bonaparte", cat: "Disciplina" },
    { text: "Nada es más difícil y, por tanto, más valioso que poder decidir.", author: "Napoleón Bonaparte", cat: "Disciplina" },
    { text: "La imaginación gobierna el mundo.", author: "Napoleón Bonaparte", cat: "Propósito" },
    { text: "Un líder es un comerciante de esperanza.", author: "Napoleón Bonaparte", cat: "Carácter" },
    { text: "La grandeza no consiste en no caer nunca, sino en levantarse cada vez que caes.", author: "Atribuida a Napoleón Bonaparte", cat: "Dolor" },
    { text: "La mejor manera de mantener la palabra es no darla.", author: "Napoleón Bonaparte", cat: "Carácter" },
    { text: "La estrategia es el arte de hacer uso del tiempo y del espacio.", author: "Napoleón Bonaparte", cat: "Disciplina" },
    { text: "Imposible es una palabra que solo se encuentra en el diccionario de los necios.", author: "Atribuida a Napoleón Bonaparte", cat: "Disciplina" },
    { text: "El hombre que puede alejarse de lo que desea por el bien de lo que debe llegar a ser, es un hombre que nadie puede poseer.", author: "Epicteto", cat: "Disciplina" }
];

// Rutinas de fábrica: la del perfil Hombre (m) y la del perfil Mujer (f)
const ROUTINE_TEMPLATES = {
    m: {
        name: "PPL + Torso",
        data: [
            {
                day: "Día 1: Push",
                icon: "fa-hand-fist",
                title: "Día 1: Empuje (Push)",
                focus: "Pecho, Hombros & Bíceps",
                exercises: [
                    {
                        id: "push_e1",
                        name: "Press de banca plano con barra",
                        series: "3 series x 6-10 reps",
                        machine: "Bench Press / Barra Olímpica",
                        hint: "Fuerza base. Escápulas retraídas y movimiento controlado."
                    },
                    {
                        id: "push_e2",
                        name: "Press inclinado con mancuernas",
                        series: "3 series x 8-12 reps",
                        machine: "Banco ~30° + Mancuernas",
                        hint: "Enfoque en pecho superior. No conviertas el movimiento en press de hombros."
                    },
                    {
                        id: "push_e3",
                        name: "Crossovers en polea alta",
                        series: "3 series x 10-15 reps",
                        machine: "Poleas Altas + Cuerda o Agarres",
                        hint: "Tira de arriba hacia abajo y cruza ligeramente las manos abajo. Enfoque en la porción inferior del pecho."
                    },
                    {
                        id: "push_e4",
                        name: "Press militar con mancuernas sentado",
                        series: "3 series x 6-10 reps",
                        machine: "Banco a 90° + Mancuernas",
                        hint: "Fuerza y desarrollo de hombros. Espalda firme contra el respaldo."
                    },
                    {
                        id: "push_e5",
                        name: "Elevaciones laterales con mancuernas",
                        series: "3 series x 8-15 reps",
                        machine: "Mancuernas",
                        hint: "Movimiento controlado. Busca tensión en el deltoides lateral, no balanceo."
                    },
                    {
                        id: "push_e6",
                        name: "Curl de bíceps con mancuernas",
                        series: "3 series x 8-14 reps",
                        machine: "Mancuernas",
                        hint: "Codos relativamente quietos. No uses impulso para levantar el peso."
                    },
                    {
                        id: "push_e7",
                        name: "Curl martillo",
                        series: "3 series x 8-14 reps",
                        machine: "Mancuernas",
                        hint: "Trabaja bíceps y braquial, ayudando a dar un brazo fuerte y atlético."
                    }
                ]
            },
            {
                day: "Día 2: Pull",
                icon: "fa-dumbbell",
                title: "Día 2: Tirón (Pull)",
                focus: "Espalda, Tríceps & Deltoide Posterior",
                exercises: [
                    {
                        id: "pull_e1",
                        name: "Jalón al pecho",
                        series: "3 series x 6-10 reps",
                        machine: "Polea alta",
                        hint: "Agarre abierto. Lleva los codos hacia abajo y siente el trabajo en los dorsales."
                    },
                    {
                        id: "pull_e2",
                        name: "Remo sentado en polea",
                        series: "3 series x 8-12 reps",
                        machine: "Polea baja",
                        hint: "Agarre cerrado/neutro. Lleva los codos hacia atrás y aprieta la espalda media."
                    },
                    {
                        id: "pull_e3",
                        name: "Remo con pecho apoyado",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina / Banco inclinado + Mancuernas",
                        hint: "Agarre neutro. Controla el movimiento y enfócate en espalda media/alta."
                    },
                    {
                        id: "pull_e4",
                        name: "Face Pull",
                        series: "3 series x 12-15 reps",
                        machine: "Polea alta + Cuerda",
                        hint: "Deltoide posterior y parte alta de la espalda. Tira hacia la cara con control."
                    },
                    {
                        id: "pull_e5",
                        name: "Extensión de tríceps en polea con cuerda",
                        series: "3 series x 8-14 reps",
                        machine: "Polea alta + Cuerda",
                        hint: "Controla la bajada y abre ligeramente la cuerda al final."
                    },
                    {
                        id: "pull_e6",
                        name: "Extensión de tríceps sobre la cabeza en polea",
                        series: "3 series x 10-15 reps",
                        machine: "Polea + Cuerda",
                        hint: "Gran estiramiento para la cabeza larga del tríceps. Codos relativamente fijos."
                    },
                    {
                        id: "pull_e7",
                        name: "Curl de bíceps invertido",
                        series: "3 series x 10-15 reps",
                        machine: "Barra recta o barra Z",
                        hint: "Usa un agarre pronado con las palmas hacia abajo. Mantén los codos estables y controla la bajada. Evita balancear el cuerpo."
                    }
                ]
            },
            {
                day: "Día 3: Legs",
                icon: "fa-person-running",
                title: "Día 3: Pierna & Core (Legs)",
                focus: "Cuádriceps, Glúteos, Aductores, Abductores, Pantorrillas & Core",
                exercises: [
                    {
                        id: "legs_e1",
                        name: "Sentadilla en máquina Smith",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina Smith",
                        hint: "Movimiento controlado y profundidad cómoda. Mantén la espalda estable y apoya todo el pie en el suelo."
                    },
                    {
                        id: "legs_e2",
                        name: "Prensa de piernas a 45°",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina Prensa 45°",
                        hint: "Baja con control, mantén los pies estables y no bloquees las rodillas al subir."
                    },
                    {
                        id: "legs_e3",
                        name: "Extensión de piernas sentado",
                        series: "2 series x 10-15 reps",
                        machine: "Máquina Leg Extension",
                        hint: "Movimiento controlado y pausa breve arriba en la contracción. Evita usar impulso."
                    },
                    {
                        id: "legs_e4",
                        name: "Hip Thrust",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina Hip Thrust",
                        hint: "Empuja con todo el pie, especialmente con los talones, y aprieta los glúteos arriba sin hiperextender la espalda."
                    },
                    {
                        id: "legs_e5",
                        name: "Aductores en máquina",
                        series: "2-3 series x 10-15 reps",
                        machine: "Máquina de Aductores",
                        hint: "Cierra las piernas de forma controlada y regresa lentamente sin dejar que el peso caiga."
                    },
                    {
                        id: "legs_e6",
                        name: "Abductores en máquina",
                        series: "2-3 series x 10-15 reps",
                        machine: "Máquina de Abductores",
                        hint: "Abre las piernas de forma controlada y mantén una breve contracción al final del movimiento."
                    },
                    {
                        id: "legs_e7",
                        name: "Elevación de talones sentado",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina de Pantorrillas Sentado",
                        hint: "Estira abajo y haz una pausa arriba. Usa un recorrido completo y evita rebotar."
                    },
                    {
                        id: "legs_e8",
                        name: "Curl femoral tumbado",
                        series: "3 series x 8-12 reps",
                        machine: "Máquina de Curl Femoral Tumbado",
                        hint: "Mantén la cadera apoyada, flexiona las rodillas de forma controlada y aprieta los isquios arriba. No levantes la cadera para ayudarte."
                    },
                ]
            },
            {
                day: "Día 4: Torso",
                icon: "fa-shield-halved",
                title: "Día 4: Torso Completo, Fuerza Posterior & Abdomen",
                focus: "Cadena Posterior, Espalda, Pecho, Hombros & Core",
                exercises: [
                    {
                        id: "torso_e1",
                        name: "Peso muerto rumano",
                        series: "3 series x 8-10 reps",
                        machine: "Barra Olímpica o Mancuernas",
                        hint: "Fuerza real en la cadena posterior. Lleva la cadera hacia atrás, mantén la espalda neutra y siente el estiramiento en los isquiotibiales."
                    },
                    {
                        id: "torso_e2",
                        name: "Remo T-Bar apoyado en pecho",
                        series: "3 series x 6-10 reps",
                        machine: "Chest-Supported T-Bar Row Machine",
                        hint: "Tira pesado con control. Enfócate en espalda media y densidad."
                    },
                    {
                        id: "torso_e3",
                        name: "Aperturas en máquina (Pec Deck)",
                        series: "2 series x 10-15 reps",
                        machine: "Pec Deck Machine",
                        hint: "Controla el estiramiento y aprieta el pecho al cerrar."
                    },
                    {
                        id: "torso_e4",
                        name: "Pec Deck invertido (Rear Delt Fly)",
                        series: "3 series x 12-15 reps",
                        machine: "Pec Deck Machine (Sentado al revés)",
                        hint: "Enfócate en deltoide posterior y parte alta de la espalda."
                    },
                    {
                        id: "torso_e5",
                        name: "Remo unilateral con mancuerna",
                        series: "3 series x 8-12 reps",
                        machine: "Mancuerna + Banco",
                        hint: "Tira el codo hacia atrás y enfócate en el dorsal. Mantén el torso estable."
                    },
                    {
                        id: "torso_e6",
                        name: "Ab Coaster",
                        series: "3 series x 10-15 reps",
                        machine: "Máquina Ab Coaster",
                        hint: "Mantén las rodillas juntas y usa la fuerza de la pared abdominal inferior para deslizar el carro hacia arriba, evitando usar el impulso de las piernas o los brazos."
                    },
                    {
                        id: "torso_e7",
                        name: "Crunch en polea alta",
                        series: "3 series x 10-15 reps",
                        machine: "Polea Alta + Cuerda",
                        hint: "Flexiona el torso usando el abdomen y controla el regreso."
                    }
                ]
            },
           {
                day: "Día 5: Bonus",
                icon: "fa-bolt",
                title: "Día 5: Bonus — Fuerza, Brazos & Condición",
                focus: "Fuerza Real, Brazos, Agarre & Condición",
                isBonus: true,
                exercises: [
                    {
                        id: "bonus_e1",
                        name: "Curl de bíceps en polea",
                        series: "3 series x 8-12 reps",
                        machine: "Polea baja",
                        hint: "Movimiento controlado y contracción completa del bíceps."
                    },
                    {
                        id: "bonus_e2",
                        name: "Extensión de tríceps cruzada en polea",
                        series: "3 series x 10-12 reps",
                        machine: "Polea alta doble (sin agarre o con mosquetones)",
                        hint: "Toma el cable izquierdo con la mano derecha y viceversa. Manten los codos fijos a los lados y extiende los brazos de forma cruzada buscando una contracción máxima."
                    },
                    {
                        id: "bonus_e3",
                        name: "Face Pull",
                        series: "3 series x 12-15 reps",
                        machine: "Polea alta + Cuerda",
                        hint: "Lleva la cuerda hacia la cara y enfócate en deltoides posteriores y espalda alta."
                    },
                    {
                        id: "bonus_e4",
                        name: "Flexión de muñeca con antebrazo flexionado",
                        series: "3 series x 12-20 reps",
                        machine: "Mancuerna o barra ligera",
                        hint: "Mantén los codos flexionados y los brazos estables. Mueve principalmente las muñecas, llevando las manos hacia arriba y abajo de forma controlada. Evita usar impulso."
                    },
                    {
                        id: "bonus_e5",
                        name: "Extensión inversa de muñeca en polea sentado",
                        series: "3 series x 12-15 reps",
                        machine: "Polea baja + Barra recta / Banco",
                        hint: "Agarre prono (palmas hacia abajo), antebrazos apoyados sobre los muslos o el banco. Sube usando solo la extensión de las muñecas y controla el descenso sin rebotar."
                    },
                    {
                        id: "bonus_e6",
                        name: "Cardio moderado",
                        series: "30-35 minutos",
                        machine: "Caminadora / Bicicleta / Elíptica",
                        hint: "Ritmo moderado. Termina sintiéndote mejor, no destruido."
                    }
                ]
            }
        ]
    },
    f: {
        name: "Glúteo, Pierna & Espalda",
        data: [
            {
                day: "Día 1: Pierna & Cuádriceps",
                icon: "fa-person-running",
                title: "Día 1: Pierna & Glúteo (Cuádriceps Focus)",
                focus: "Fuerza de Tren Inferior & Tono Muscular",
                exercises: [
                    { id: "her_e1", name: "Sentadilla libre o con mancuernas", series: "3 series x 8-10 reps", machine: "Rack / Mancuernas", hint: "Baja controlado hasta romper el paralelo." },
                    { id: "her_e2", name: "Prensa inclinada a 45°", series: "3 series x 10-12 reps", machine: "Máquina Prensa 45°", hint: "Pies a ancho de hombros en el centro de la plataforma." },
                    { id: "her_e3", name: "Zancadas caminando con mancuernas", series: "3 series x 12 pasos por pierna", machine: "Mancuernas", hint: "Paso firme, mantén el torso erguido." },
                    { id: "her_e4", name: "Extensión de cuádriceps en máquina", series: "3 series x 12-15 reps", machine: "Máquina de Cuádriceps", hint: "Pausa de 1 segundo arriba sosteniendo el peso." },
                    { id: "her_e5", name: "Elevación de talones para pantorrilla", series: "4 series x 15 reps", machine: "Escalón / Máquina", hint: "Rango completo de movimiento arriba y abajo." }
                ]
            },
            {
                day: "Día 2: Espalda & Hombro",
                icon: "fa-weight-hanging",
                title: "Día 2: Espalda & Hombro (Jalón)",
                focus: "Postura, Espalda Estilizada & Hombros",
                exercises: [
                    { id: "her_e6", name: "Jalón al pecho con agarre ancho", series: "3 series x 10-12 reps", machine: "Lat Pulldown Machine", hint: "Saca el pecho y lleva la barra a la clavícula." },
                    { id: "her_e7", name: "Remo unilateral con mancuerna o en máquina", series: "3 series x 10-12 reps", machine: "Banco + Mancuerna / Máquina", hint: "Jala el codo hacia la cadera concentrando la espalda." },
                    { id: "her_e8", name: "Press militar con mancuernas sentado", series: "3 series x 10-12 reps", machine: "Banco a 90° + Mancuernas", hint: "Desarrolla forma en los hombros con buena estabilidad." },
                    { id: "her_e9", name: "Elevaciones laterales con mancuernas", series: "3 series x 15 reps", machine: "Mancuernas livianas", hint: "Controla la bajada sin columpiar el cuerpo." },
                    { id: "her_e10", name: "Extensión de tríceps en polea con cuerda", series: "3 series x 12-15 reps", machine: "Polea Alta + Cuerda", hint: "Extiende los brazos manteniendo codos pegados al cuerpo." }
                ]
            },
            {
                day: "Día 3: Glúteo & Isquios",
                icon: "fa-heart",
                title: "Día 3: Glúteo & Cadena Posterior",
                focus: "Desarrollo de Glúteos e Isquiotibiales",
                exercises: [
                    { id: "her_e11", name: "Hip Thrust con barra o máquina", series: "4 series x 8-10 reps", machine: "Banco + Barra / Hip Thrust Machine", hint: "Empuja con los talones y aprieta arriba 1-2 segundos." },
                    { id: "her_e12", name: "Peso muerto rumano con mancuernas", series: "3 series x 10-12 reps", machine: "Mancuernas", hint: "Lleva la cadera hacia atrás sintiendo el estiramiento en isquios." },
                    { id: "her_e13", name: "Prensa (Pies altos y separados)", series: "3 series x 12 reps", machine: "Prensa de Piernas", hint: "Colocar los pies arriba da mayor enfoque al glúteo." },
                    { id: "her_e14", name: "Curl femoral tumbado o sentado", series: "3 series x 12-15 reps", machine: "Máquina Curl Femoral", hint: "Movimiento fluido sin descolgar el peso bruscamente." },
                    { id: "her_e15", name: "Abducciones de cadera en máquina o polea", series: "3 series x 15-20 reps", machine: "Máquina Abductora / Polea", hint: "Trabaja el glúteo medio para dar forma lateral." }
                ]
            },
            {
                day: "Día 4: Torso Completo & Core",
                icon: "fa-shield-halved",
                title: "Día 4: Torso Completo & Core",
                focus: "Densidad de Espalda, Pecho & Abdomen",
                exercises: [
                    { id: "her_e16", name: "Remo en polea baja con agarre estrecho", series: "3 series x 10-12 reps", machine: "Seated Cable Row", hint: "Mantiene la postura erguida al contraer la espalda." },
                    { id: "her_e17", name: "Flexiones de pecho (con rodillas) o Chest Press", series: "3 series x 10-12 reps", machine: "Piso / Chest Press Machine", hint: "Fuerza pectoral y estabilidad en hombros." },
                    { id: "her_e18", name: "Face Pulls en polea", series: "3 series x 15 reps", machine: "Polea Alta + Cuerda", hint: "Excelente ejercicio para la salud y postura del hombro." },
                    { id: "her_e19", name: "Curl de bíceps alterno con mancuernas", series: "3 series x 12 reps", machine: "Mancuernas", hint: "Controla la rotación de la muñeca al subir." },
                    { id: "her_e20", name: "Planchas abdominales sustains", series: "3 series x 45 seg", machine: "Colchoneta", hint: "Mantén abdomen y glúteos firmes en línea recta." }
                ]
            }
        ]
    }
};


// ============================= //
// Perfil: Hombre / Mujer + paleta //
// ============================= //
// Cada paleta: color principal (p) y secundario (s), en "R G B" (ver :root en styles.css)
const PALETTES = {
    ocean: { name: 'Océano', p: ['191 219 254', '147 197 253', '96 165 250', '59 130 246', '37 99 235'], s: ['110 231 183', '52 211 153', '16 185 129', '5 150 105'] },
    rose:  { name: 'Rosa',   p: ['251 207 232', '249 168 212', '244 114 182', '236 72 153', '219 39 119'], s: ['196 181 253', '167 139 250', '139 92 246', '124 58 237'] },
    fire:  { name: 'Fuego',  p: ['254 215 170', '253 186 116', '251 146 60', '249 115 22', '234 88 12'], s: ['253 230 138', '252 211 77', '251 191 36', '217 119 6'] },
};
const GENDER_PALETTE = { m: 'ocean', f: 'rose' };   // paleta por defecto de cada perfil
const P_SHADES = [200, 300, 400, 500, 600], S_SHADES = [300, 400, 500, 600];

function applyPalette() {
    const pal = PALETTES[profile?.palette] || PALETTES.ocean;
    const st = document.documentElement.style;
    P_SHADES.forEach((n, i) => st.setProperty(`--p-${n}`, pal.p[i]));
    S_SHADES.forEach((n, i) => st.setProperty(`--s-${n}`, pal.s[i]));
}
const paletteHex = (key = 'p', i = 3) => '#' + (PALETTES[profile?.palette] || PALETTES.ocean)[key][i]
    .split(' ').map(n => Number(n).toString(16).padStart(2, '0')).join('');

// ============================= //
// Datos (rutinas, frases, perfil) //
// ============================= //
// Se cargan de localStorage; editor.js los guarda y sincroniza con Drive.
// Hasta dos rutinas: "r1" (siempre existe) y "r2" (opcional).
const DATA_KEY = 'iron_data_v1';
const ROUTINE_IDS = ['r1', 'r2'];
const newRoutine = gender => structuredClone(ROUTINE_TEMPLATES[gender] || ROUTINE_TEMPLATES.m);

// Convierte datos de la versión con dos perfiles (Él / Ella): "Él" pasa a ser la rutina 1
// con perfil Hombre, y lo de "Ella" se elimina. Sirve para lo local y para lo que llega de Drive.
function migrateData(d) {
    if (!d || !d.routines || !d.routines.him) return d;
    const { tagline, ...him } = d.routines.him;   // eslint-disable-line no-unused-vars
    d.routines = { r1: { name: ROUTINE_TEMPLATES.m.name, ...him } };
    d.profile = d.profile || { gender: 'm', palette: GENDER_PALETTE.m };
    if (d.state) d.state = { r1: d.state.him || {} };
    if (d.celebrated) d.celebrated = { r1: d.celebrated.him || null };
    return d;
}

let routines = { r1: newRoutine('m') };
let quotes = structuredClone(defaultQuotes);
let profile = null;            // { gender: 'm' | 'f', palette } — null hasta elegirlo la primera vez
let dataUpdatedAt = 0;
try {
    const saved = migrateData(JSON.parse(localStorage.getItem(DATA_KEY)));
    if (saved) {
        routines = saved.routines?.r1 ? saved.routines : routines;
        quotes = saved.quotes || quotes;
        profile = saved.profile || null;
        localStorage.setItem(DATA_KEY, JSON.stringify({ routines, quotes, profile, updatedAt: saved.updatedAt || 0 }));
        dataUpdatedAt = saved.updatedAt || 0;
    }
} catch (e) { /* datos corruptos: se usan los de fábrica */ }

// Casillas y celebración de la versión vieja: las de "Él" pasan a la rutina 1, las de "Ella" se borran
(function migrateLocalState() {
    const move = (from, to) => {
        const v = localStorage.getItem(from);
        if (v !== null && localStorage.getItem(to) === null) localStorage.setItem(to, v);
        localStorage.removeItem(from);
    };
    move('iron_routine_state_him', 'iron_routine_state_r1');
    move('iron_week_celebrated_him', 'iron_week_celebrated_r1');
    ['iron_routine_state_her', 'iron_week_celebrated_her', 'iron_active_user'].forEach(k => localStorage.removeItem(k));
})();

let currentRoutine = localStorage.getItem('iron_active_routine');
if (!routines[currentRoutine]) currentRoutine = 'r1';
let currentTab = 0;
let checkedState = {};
applyPalette();

// ============================= //
// Estado guardado                //
// ============================= //
function loadUserState() {
    const saved = localStorage.getItem(`iron_routine_state_${currentRoutine}`);
    checkedState = saved ? JSON.parse(saved) : {};
}

function saveUserState() {
    localStorage.setItem(`iron_routine_state_${currentRoutine}`, JSON.stringify(checkedState));
}

// ============================= //
// Sidebar                        //
// ============================= //
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const isOpen = !sidebar.classList.contains('-translate-x-full');

    sidebar.classList.toggle('-translate-x-full', isOpen);
    overlay.classList.toggle('opacity-0', isOpen);
    overlay.classList.toggle('pointer-events-none', isOpen);
    sidebar.inert = isOpen;                       // no se puede tabular a un panel cerrado
    sidebar.setAttribute('aria-hidden', String(isOpen));
}

function switchRoutine(id) {
    if (!routines[id]) return;
    currentRoutine = id;
    localStorage.setItem('iron_active_routine', currentRoutine);
    currentTab = 0;
    loadUserState();
    updateSidebarUI();
    renderTabsNavigation();
    renderTab(currentTab);
    updateProgress();
    toggleSidebar();
}

// Menú lateral: perfil, paleta y la lista de rutinas (máximo 2)
function updateSidebarUI() {
    const gender = profile?.gender || 'm', palette = profile?.palette || GENDER_PALETTE[gender];
    document.querySelectorAll('[data-gender]').forEach(b => {
        const on = b.dataset.gender === gender;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
    });

    const pp = document.getElementById('palette-picker');
    if (pp) pp.innerHTML = Object.entries(PALETTES).map(([k, pal]) => `
        <button type="button" onclick="setPalette('${k}')" aria-pressed="${k === palette}"
                class="palette-btn${k === palette ? ' is-active' : ''}">
            <span class="swatch" style="--a: rgb(${pal.p[3]}); --b: rgb(${pal.s[2]})"></span>${pal.name}
        </button>`).join('');

    const ids = ROUTINE_IDS.filter(id => routines[id]);
    const list = document.getElementById('routine-list');
    if (list) list.innerHTML = ids.map(id => {
        const r = routines[id], on = id === currentRoutine;
        const n = r.data.reduce((a, d) => a + d.exercises.length, 0);
        return `
            <div class="routine-row">
                <button type="button" onclick="switchRoutine('${id}')" aria-current="${on}" class="routine-btn${on ? ' is-active' : ''}">
                    <span class="flex items-center gap-3 min-w-0">
                        <i class="fa-solid fa-dumbbell text-blue-500"></i>
                        <span class="block min-w-0">
                            <span class="block text-sm font-semibold text-gray-200 truncate">${escapeHTML(r.name)}</span>
                            <span class="block text-[10px] text-gray-400">${r.data.length} días · ${n} ejercicios</span>
                        </span>
                    </span>
                    <i class="fa-solid fa-chevron-right chev"></i>
                </button>
                <button type="button" onclick="editRoutine('${id}')" class="routine-edit" aria-label="Editar rutina ${escapeHTML(r.name)}"><i class="fa-solid fa-pen"></i></button>
            </div>`;
    }).join('') + (ids.length < ROUTINE_IDS.length
        ? `<button type="button" onclick="addRoutine()" class="routine-add"><i class="fa-solid fa-plus"></i> Crear segunda rutina</button>` : '');
    const count = document.getElementById('routine-count');
    if (count) count.textContent = `${ids.length}/${ROUTINE_IDS.length}`;

    document.getElementById('routine-tagline').innerHTML =
        `<i class="fa-solid fa-compass"></i> ${escapeHTML(routines[currentRoutine].name)} • Fuerza &amp; Disciplina`;
}

// ============================= //
// Pestañas de días               //
// ============================= //
function dayProgress(day) {
    const total = day.exercises.length;
    const done = day.exercises.filter(ex => checkedState[ex.id]).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function renderTabsNavigation() {
    const container = document.getElementById('tabs-container');
    const days = routines[currentRoutine].data;

    container.innerHTML = days.map((d, i) => {
        const on = i === currentTab;
        return `
            <button type="button" role="tab" aria-selected="${on}" onclick="switchTab(${i})"
                    class="tab-btn${on ? ' active' : ''}">
                <i class="fa-solid ${d.icon} tab-icon"></i>
                <span>${d.day}</span>
                <span class="tab-count">0/0</span>
                <span class="tab-progress"></span>
            </button>`;
    }).join('');

    updateDayMeters();
}

function switchTab(index) {
    currentTab = index;
    const tabs = document.querySelectorAll('#tabs-container .tab-btn');
    tabs.forEach((btn, i) => {
        btn.classList.toggle('active', i === index);
        btn.setAttribute('aria-selected', String(i === index));
    });
    tabs[index]?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest'
    });
    renderTab(index);
}

// Actualiza contadores de pestañas + anillo del día activo (sin volver a dibujar nada)
function updateDayMeters(celebrate = false) {
    const days = routines[currentRoutine].data;

    document.querySelectorAll('#tabs-container .tab-btn').forEach((btn, i) => {
        if (!days[i]) return;
        const { done, total, pct } = dayProgress(days[i]);
        btn.style.setProperty('--p', pct + '%');
        btn.querySelector('.tab-count').textContent = `${done}/${total}`;
        btn.classList.toggle('is-complete', total > 0 && done === total);
    });

    const meter = document.getElementById('day-meter');
    const day = days[currentTab];
    if (meter && day) {
        const { done, total, pct } = dayProgress(day);
        const complete = total > 0 && done === total;
        const wasComplete = meter.classList.contains('is-complete');

        meter.style.setProperty('--p', pct);
        meter.querySelector('.day-meter-text').textContent = `${done}/${total}`;
        meter.classList.toggle('is-complete', complete);

        if (celebrate && complete && !wasComplete && !prefersReducedMotion) {
            meter.classList.remove('pop');
            void meter.offsetWidth;               // reinicia la animación
            meter.classList.add('pop');
        }
    }
}

// ============================= //
// Lista de ejercicios            //
// ============================= //
function renderTab(index) {
    const container = document.getElementById('workout-container');
    const data = routines[currentRoutine].data[index];

    let html = `
        <div class="day-header">
            <div class="min-w-0">
                <h2 class="text-xl font-bold text-white font-serif">${data.title}</h2>
                <p class="text-xs text-blue-400 font-medium">${data.focus}</p>
            </div>
            <div id="day-meter" class="day-meter" role="img" aria-label="Progreso del día">
                <svg viewBox="0 0 36 36" aria-hidden="true">
                    <circle class="ring-bg" cx="18" cy="18" r="15.5" pathLength="100"></circle>
                    <circle class="ring-fg" cx="18" cy="18" r="15.5" pathLength="100"></circle>
                </svg>
                <span class="day-meter-text">0/0</span>
            </div>
        </div>
    `;

    data.exercises.forEach((ex, i) => {
        const isChecked = checkedState[ex.id] ? 'checked' : '';
        html += `
            <label class="ex-card glow-card" style="--i:${i}">
                <input type="checkbox" class="ex-check" ${isChecked} onchange="toggleCheck('${ex.id}', this)">
                <span class="ex-bar" aria-hidden="true"></span>
                <span class="ex-box" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none"><path d="M5.5 12.5l4.2 4.2 8.8-9" pathLength="1"></path></svg>
                </span>
                <div class="ex-body">
                    <div><span class="ex-name">${ex.name}</span></div>
                    <div class="ex-series">${ex.series}</div>
                    <div class="ex-chips">
                        <span class="ex-chip"><i class="fa-solid fa-cube text-blue-500"></i><span>${ex.machine}</span></span>
                        <span class="ex-chip"><i class="fa-solid fa-lightbulb text-amber-500"></i><span>${ex.hint}</span></span>
                    </div>
                </div>
            </label>
        `;
    });

    container.innerHTML = html;
    updateDayMeters();
}

function toggleCheck(id, el) {
    checkedState[id] = el ? el.checked : !checkedState[id];
    saveUserState();

    // Pequeño "pop" en la casilla al marcar
    if (el && el.checked && !prefersReducedMotion) {
        const box = el.parentElement.querySelector('.ex-box');
        box.classList.remove('pop');
        void box.offsetWidth;
        box.classList.add('pop');
    }
    updateProgress(true);
}

// ============================= //
// Progreso                       //
// ============================= //
function tweenNumber(el, to, suffix = '') {
    const from = el.dataset.v !== undefined ? Number(el.dataset.v) : (parseInt(el.textContent, 10) || 0);
    el.dataset.v = to;
    cancelAnimationFrame(el._raf);

    if (prefersReducedMotion || from === to) {
        el.textContent = to + suffix;
        return;
    }
    const start = performance.now();
    const dur = 450;
    const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(from + (to - from) * eased) + suffix;
        if (t < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
}

function updateProgress(fromToggle = false) {
    const routineData = routines[currentRoutine].data;
    const bonusProgressLabel = document.getElementById('bonus-progress-container');
    const bonusProgressBar = document.getElementById('bonus-bar-container');

    let total = 0;
    let completed = 0;

    routineData.filter(d => !d.isBonus).forEach(d => {
        d.exercises.forEach(ex => {
            total++;
            if (checkedState[ex.id]) completed++;
        });
    });

    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    const bar = document.getElementById('progress-bar');
    bar.style.width = percent + '%';
    bar.classList.toggle('is-complete', percent === 100);
    tweenNumber(document.getElementById('progress-percent'), percent, '%');
    tweenNumber(document.getElementById('stat-completed'), completed);
    tweenNumber(document.getElementById('stat-total'), total);

    // Barra bonus (solo si la rutina tiene Día Bonus)
    const bonusDay = routineData.find(d => d.isBonus);
    if (bonusDay) {
        bonusProgressLabel.style.display = 'flex';
        bonusProgressBar.style.display = 'block';

        const bonusCompleted = bonusDay.exercises.filter(ex => checkedState[ex.id]).length;
        const bonusPercent = bonusDay.exercises.length > 0
            ? Math.round((bonusCompleted / bonusDay.exercises.length) * 100) : 0;

        document.getElementById('bonus-bar').style.width = bonusPercent + '%';
        tweenNumber(document.getElementById('bonus-percent'), bonusPercent, '%');
    } else {
        bonusProgressLabel.style.display = 'none';
        bonusProgressBar.style.display = 'none';
    }

    updateDayMeters(fromToggle);
    checkWeekCompletion();
}

function checkWeekCompletion() {
    const requiredDays = routines[currentRoutine].data.filter(d => !d.isBonus);
    const allRequiredDone = requiredDays.every(day =>
        day.exercises.every(ex => checkedState[ex.id])
    );

    const celebKey = `iron_week_celebrated_${currentRoutine}`;
    const alreadyCelebrated = localStorage.getItem(celebKey) === 'true';

    if (allRequiredDone && !alreadyCelebrated) {
        localStorage.setItem(celebKey, 'true');
        showVictoryModal();
    } else if (!allRequiredDone && alreadyCelebrated) {
        localStorage.setItem(celebKey, 'false');
    }
}

// ============================= //
// Modal de celebración + confeti //
// ============================= //
let confettiRaf = null;

function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas || prefersReducedMotion) return;

    cancelAnimationFrame(confettiRaf);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = [paletteHex('p', 3), paletteHex('p', 2), paletteHex('s', 2), paletteHex('s', 1), '#F3F4F6'];
    const pieces = Array.from({ length: 120 }, () => ({
        x: w / 2 + (Math.random() - 0.5) * 90,
        y: h * 0.45,
        vx: (Math.random() - 0.5) * 15,
        vy: -Math.random() * 15 - 4,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        round: Math.random() < 0.35,
        life: 0,
        ttl: 130 + Math.random() * 90
    }));

    const tick = () => {
        ctx.clearRect(0, 0, w, h);
        let alive = 0;
        for (const p of pieces) {
            p.life++;
            p.vy += 0.36;
            p.vx *= 0.99;
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vr;
            const alpha = 1 - p.life / p.ttl;
            if (alpha <= 0 || p.y > h + 20) continue;
            alive++;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.round) {
                ctx.beginPath();
                ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            }
            ctx.restore();
        }
        if (alive) confettiRaf = requestAnimationFrame(tick);
        else ctx.clearRect(0, 0, w, h);
    };
    tick();
}

function showVictoryModal() {
    const modalText = document.getElementById('victory-text');
    const r = routines[currentRoutine], days = r.data.filter(d => !d.isBonus).length;
    modalText.innerText = `Como el caballero que baja del tren al final de una larga travesía, dejas el peso en el andén. Completaste los ${days} días de «${r.name}»: el trabajo duro ya está hecho.`;

    document.getElementById('victory-modal').classList.remove('hidden');
    document.body.classList.add('victory-active');
    launchConfetti();
    document.querySelector('#victory-modal .victory-btn')?.focus();
}

function closeVictoryModal() {
    cancelAnimationFrame(confettiRaf);
    document.getElementById('victory-modal').classList.add('hidden');
    document.body.classList.remove('victory-active');
}

// ============================= //
// Reiniciar progreso             //
// ============================= //
function resetRoutine() {
    if (confirm("¿Quieres limpiar todas las casillas guardadas para esta rutina?")) {
        checkedState = {};
        localStorage.removeItem(`iron_routine_state_${currentRoutine}`);
        localStorage.removeItem(`iron_week_celebrated_${currentRoutine}`);
        renderTab(currentTab);
        updateProgress();
    }
}

// ============================================================ //
//  FILOSOFÍA DIARIA — CATEGORÍAS                                //
// ============================================================ //
const QUOTE_CATEGORY_META = {
    "Todas":      { icon: "fa-layer-group",    color: "#94A3B8" },
    "Disciplina": { icon: "fa-hammer",         color: "#3B82F6" },
    "Propósito":  { icon: "fa-bullseye",       color: "#10B981" },
    "Carácter":   { icon: "fa-chess-knight",   color: "#F59E0B" },
    "Dolor":      { icon: "fa-heart-crack",    color: "#F97316" },
    "Fe":         { icon: "fa-cross",          color: "#A78BFA" },
    "Libertad":   { icon: "fa-dove",           color: "#38BDF8" },
    "Amor":       { icon: "fa-heart",          color: "#F472B6" },
    "Existencia": { icon: "fa-hourglass-half", color: "#818CF8" }
};
const quoteCategories = Object.keys(QUOTE_CATEGORY_META);

let activeQuoteCategory = "Todas";
try {
    const saved = localStorage.getItem('iron_quote_category');
    if (saved && quoteCategories.includes(saved)) activeQuoteCategory = saved;
} catch (e) { /* localStorage no disponible */ }

let currentQuote = null;
const quoteBags = {};   // "bolsa" por categoría: no se repite ninguna cita hasta ver todas

function getQuotesByCategory(category) {
    return category === "Todas" ? quotes : quotes.filter(q => q.cat === category);
}

function escapeHTML(str) {
    return str.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function pickQuote(category) {
    let bag = quoteBags[category];
    if (!bag || !bag.length) {
        bag = getQuotesByCategory(category).slice();
        for (let i = bag.length - 1; i > 0; i--) {          // Fisher–Yates
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        // evita que la primera de la nueva bolsa sea la misma que se acaba de ver
        if (bag.length > 1 && bag[bag.length - 1] === currentQuote) {
            [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
        }
        quoteBags[category] = bag;
    }
    return bag.pop();
}

// "Marco Aurelio (Meditaciones)"  ->  { name: "Marco Aurelio", work: "Meditaciones" }
function splitAuthor(author) {
    const m = author.match(/^(.*?)\s*\((.*)\)\s*$/);
    return m ? { name: m[1], work: m[2] } : { name: author, work: '' };
}

// Construye los botones de categoría (una sola vez)
function buildQuoteCategories() {
    const box = document.getElementById('quote-categories');
    if (!box) return;

    box.innerHTML = quoteCategories.map(cat => {
        const meta = QUOTE_CATEGORY_META[cat];
        const count = getQuotesByCategory(cat).length;
        return `
            <button type="button" class="quote-category" data-cat="${cat}"
                    style="--c:${meta.color}" aria-pressed="false"
                    onclick="setQuoteCategory('${cat}')">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${cat}</span>
                <span class="count">${count}</span>
            </button>`;
    }).join('');

    // Desvanecido en los bordes solo cuando hay más chips fuera de vista
    const updateFades = () => {
        const max = box.scrollWidth - box.clientWidth;
        box.style.setProperty('--fl', box.scrollLeft > 4 ? '28px' : '0px');
        box.style.setProperty('--fr', box.scrollLeft < max - 4 ? '28px' : '0px');
    };
    box.addEventListener('scroll', updateFades, { passive: true });
    window.addEventListener('resize', updateFades);
    updateFades();

    syncQuoteCategoryUI(false);
}

// Marca el botón activo (sin reconstruir, para que la transición se vea)
function syncQuoteCategoryUI(scroll = true) {
    const box = document.getElementById('quote-categories');
    if (!box) return;

    box.querySelectorAll('.quote-category').forEach(btn => {
        const on = btn.dataset.cat === activeQuoteCategory;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', String(on));
    });

    const active = box.querySelector('.quote-category.active');
    if (scroll && active) {
        box.scrollTo({
            left: active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2,
            behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
    }
}

function setQuoteCategory(category) {
    activeQuoteCategory = category;
    try { localStorage.setItem('iron_quote_category', category); } catch (e) { /* noop */ }
    syncQuoteCategoryUI();
    renderQuote(true);
}

// Muestra una cita: palabra por palabra, con su categoría y color
function renderQuote(animate = false) {
    const quote = pickQuote(activeQuoteCategory);
    if (!quote) return;
    currentQuote = quote;

    const meta = QUOTE_CATEGORY_META[quote.cat] || QUOTE_CATEGORY_META["Todas"];
    const card = document.getElementById('quote-card');
    const textEl = document.getElementById('quote-text');
    const badge = document.getElementById('quote-badge');
    const authorEl = document.getElementById('quote-author');
    if (!card || !textEl || !badge || !authorEl) return;

    // El color de toda la tarjeta sigue a la categoría de la cita actual
    card.style.setProperty('--cat', meta.color);

    // Texto con comillas tipográficas, envuelto palabra por palabra
    const words = escapeHTML(quote.text).split(/\s+/);
    words[0] = '“' + words[0];
    words[words.length - 1] += '”';
    textEl.classList.toggle('animate', animate);
    textEl.innerHTML = words
        .map((w, i) => `<span class="qw" style="--w:${Math.min(i, 26)}">${w}</span>`)
        .join(' ');

    // Categoría de la cita
    badge.innerHTML = `<i class="fa-solid ${meta.icon}"></i><span>${quote.cat}</span>`;

    // Autor y obra
    const { name, work } = splitAuthor(quote.author);
    authorEl.innerHTML = `<span class="quote-author-name">— ${escapeHTML(name)}</span>` +
        (work ? `<span class="quote-author-work">${escapeHTML(work)}</span>` : '');

    if (animate) {
        [badge, authorEl].forEach(el => {
            el.classList.remove('quote-pop');
            void el.offsetWidth;
            el.classList.add('quote-pop');
        });
    }
}

function nextQuote() {
    const icon = document.querySelector('#btn-next-quote i');
    if (icon && !prefersReducedMotion) {
        icon.classList.remove('spin-once');
        void icon.offsetWidth;
        icon.classList.add('spin-once');
    }
    renderQuote(true);
}

// ============================= //
// Teclado                        //
// ============================= //
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const modal = document.getElementById('victory-modal');
    if (modal && !modal.classList.contains('hidden')) {
        closeVictoryModal();
    } else if (!document.getElementById('sidebar').classList.contains('-translate-x-full')) {
        toggleSidebar();
    }
});

// ============================= //
// Inicializar app                //
// ============================= //
window.addEventListener('DOMContentLoaded', () => {
    loadUserState();
    updateSidebarUI();
    buildQuoteCategories();
    renderQuote(false);
    renderTabsNavigation();
    renderTab(currentTab);
    updateProgress();
});