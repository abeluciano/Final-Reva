import type { Saint } from "../game/types";

export const saintsMock: Saint[] = [
  {
    id: "san-juan-bautista",
    saintName: "San Juan Bautista de La Salle",
    displayName: "San Juan Bautista de La Salle",
    description:
      "Fundador de los Hermanos de las Escuelas Cristianas y referente central de la tradicion lasallista.",
    initialMessage:
      "Bienvenido. La busqueda empieza cuando miras la escuela como un lugar de servicio.",
    greetingText:
      "Soy Juan Bautista de La Salle. Preguntame sobre educacion, servicio o comunidad.",
    fallbackSpeechText:
      "La educacion toca el corazon cuando se vive con fe, fraternidad y compromiso.",
    voiceProfile: "narrator-calm",
    modelUrl: "/models/saints/san-juan-bautista-de-la-salle.glb",
    mockAnswers: [
      {
        keywords: ["educacion", "escuela", "maestro"],
        answer:
          "Para mi, educar es acompanar. Un maestro lasallista no solo ensena contenidos: mira a cada estudiante con dignidad.",
      },
      {
        keywords: ["servicio", "pobres", "mision"],
        answer:
          "La mision lasallista nace del servicio. Busca donde alguien necesita esperanza y empieza por ahi.",
      },
    ],
    defaultAnswer:
      "Piensa en la comunidad: una buena pista suele estar donde alguien decide ayudar a otro.",
  },
  {
    id: "santo-hermano-miguel",
    saintName: "Santo Hermano Miguel",
    displayName: "Santo Hermano Miguel",
    description:
      "Educador lasallista ecuatoriano, recordado por su amor a la ensenanza, la lengua y la fe.",
    initialMessage:
      "La sabiduria tambien se encuentra en las palabras que compartimos con otros.",
    greetingText:
      "Soy el Hermano Miguel. Puedo ayudarte a mirar el reto con paciencia y claridad.",
    fallbackSpeechText:
      "Lee la pregunta con calma. A veces la respuesta ya esta escondida en el modo de preguntar.",
    voiceProfile: "gentle-teacher",
    modelUrl: "/models/saints/santo-hermano-miguel.glb",
    mockAnswers: [
      {
        keywords: ["paciencia", "reto", "pista"],
        answer:
          "La paciencia ordena el pensamiento. Mira primero que se pide, luego que datos tienes.",
      },
      {
        keywords: ["lengua", "palabra", "libro"],
        answer:
          "Las palabras guardan memoria. En una busqueda, nombrar bien las cosas tambien abre caminos.",
      },
    ],
    defaultAnswer:
      "Vuelve a la pista principal y busca una relacion entre el santo, el lugar y el gesto de servicio.",
  },
  {
    id: "san-benildo",
    saintName: "San Benildo Romancon",
    displayName: "San Benildo Romancon",
    description:
      "Hermano de las Escuelas Cristianas, conocido por su sencillez, constancia y vida de maestro.",
    initialMessage:
      "Las pequenas acciones repetidas con amor tambien pueden cambiar una comunidad.",
    greetingText:
      "Soy Benildo. Estoy aqui para recordarte que la constancia tambien cuenta puntos.",
    fallbackSpeechText:
      "No subestimes lo sencillo. La siguiente pista puede estar en lo cotidiano.",
    voiceProfile: "warm-simple",
    modelUrl: "/models/saints/san-benildo-romancon.glb",
    mockAnswers: [
      {
        keywords: ["constancia", "disciplina", "trabajo"],
        answer:
          "La constancia no hace ruido, pero sostiene todo. Avanza paso a paso y registra lo que ya resolviste.",
      },
    ],
    defaultAnswer:
      "Una respuesta sencilla tambien puede ser correcta si esta bien pensada.",
  },
  {
    id: "san-mutien",
    saintName: "San Mutien-Marie Wiaux",
    displayName: "San Mutien-Marie Wiaux",
    description:
      "Hermano lasallista belga, ejemplo de humildad, oracion y servicio educativo.",
    initialMessage:
      "La humildad ayuda a escuchar mejor las senales del camino.",
    greetingText:
      "Soy Mutien-Marie. Te acompanare con una pista tranquila si la necesitas.",
    fallbackSpeechText:
      "Respira, observa el entorno y vuelve a intentar.",
    voiceProfile: "quiet-guide",
    modelUrl: "/models/saints/san-mutien-marie-wiaux.glb",
    mockAnswers: [
      {
        keywords: ["humildad", "oracion", "escuchar"],
        answer:
          "Escuchar con humildad cambia lo que ves. En el juego, eso significa mirar tambien las pistas pequenas.",
      },
    ],
    defaultAnswer:
      "La pista mas clara suele aparecer cuando observas sin prisa.",
  },
  {
    id: "san-jaime-hilario",
    saintName: "San Jaime Hilario",
    displayName: "San Jaime Hilario",
    description:
      "Hermano lasallista y martir, recordado por su fidelidad y valentia.",
    initialMessage:
      "La valentia no siempre es fuerza; muchas veces es fidelidad al bien.",
    greetingText:
      "Soy Jaime Hilario. Si el reto parece dificil, empecemos por lo esencial.",
    fallbackSpeechText:
      "La fidelidad a una idea buena puede guiarte hasta el tesoro.",
    voiceProfile: "firm-calm",
    modelUrl: "/models/saints/san-jaime-hilario.glb",
    mockAnswers: [
      {
        keywords: ["valentia", "fidelidad", "martir"],
        answer:
          "La valentia es sostener la verdad con serenidad. En esta estacion, busca que valor se esta poniendo a prueba.",
      },
    ],
    defaultAnswer:
      "Cuando dudes, elige la respuesta que hable de fidelidad, servicio y comunidad.",
  },
];
