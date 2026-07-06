import type { Station } from "../game/types";

export const stationsMock: Station[] = [
  {
    id: "station-san-01",
    name: "Puerta de la Mision",
    type: "saint-chat",
    qrCode: "STATION_SAN_01",
    saintId: "san-juan-bautista",
    question: "Que valor inicia la busqueda lasallista?",
    correctAnswer: "servicio",
    hint: "La Salle empieza mirando a quien necesita ayuda.",
    basePoints: 120,
    introNarrationText:
      "Has llegado a la Puerta de la Mision. Aqui comienza la busqueda: mirar, escuchar y servir.",
    challengeNarrationText:
      "Conversa con San Juan Bautista de La Salle y responde que valor abre el camino de esta aventura.",
    hintNarrationText:
      "Piensa en una accion concreta hacia los demas. No es competir primero, es servir mejor.",
    saintPlacementMode: "floor",
  },
  {
    id: "station-san-02",
    name: "Biblioteca de las Palabras",
    type: "challenge",
    qrCode: "STATION_SAN_02",
    saintId: "santo-hermano-miguel",
    question: "Que actitud ayuda a resolver un reto con claridad?",
    correctAnswer: "paciencia",
    hint: "El Hermano Miguel invita a leer y pensar con calma.",
    basePoints: 100,
    introNarrationText:
      "En esta estacion, las palabras son pistas. Cada frase puede acercarte al tesoro.",
    challengeNarrationText:
      "Pregunta al Santo Hermano Miguel como ordenar tus ideas y descubre la actitud clave para avanzar.",
    hintNarrationText:
      "No corras. La respuesta tiene que ver con calma y perseverancia.",
    saintPlacementMode: "floor",
  },
  {
    id: "station-san-03",
    name: "Patio de la Constancia",
    type: "saint-chat",
    qrCode: "STATION_SAN_03",
    saintId: "san-benildo",
    question: "Que habito convierte una accion pequena en un cambio grande?",
    correctAnswer: "constancia",
    hint: "San Benildo recuerda que repetir el bien tambien transforma.",
    basePoints: 100,
    introNarrationText:
      "El patio guarda historias de esfuerzos pequenos y repetidos. Aqui cuenta la perseverancia.",
    challengeNarrationText:
      "Escucha a San Benildo y responde que habito sostiene una buena mision.",
    hintNarrationText:
      "La palabra empieza con con y termina con cia.",
    saintPlacementMode: "fixed-front",
  },
  {
    id: "station-final",
    name: "Tesoro Final",
    type: "final-treasure",
    qrCode: "STATION_TREASURE_FINAL",
    saintId: "san-jaime-hilario",
    question: "Que une a todos los santos de esta busqueda?",
    correctAnswer: "fe",
    hint: "No es solo una idea: es confianza puesta en accion.",
    basePoints: 180,
    introNarrationText:
      "Has llegado al final. El tesoro no es un objeto escondido, sino una forma de vivir la mision.",
    challengeNarrationText:
      "Reune lo aprendido y responde que fuerza interior une servicio, paciencia, constancia y valentia.",
    hintNarrationText:
      "Es una palabra corta que sostiene una vida larga.",
    saintPlacementMode: "floor",
  },
];
